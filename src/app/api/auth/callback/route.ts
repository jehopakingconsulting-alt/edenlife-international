import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { callbackPath, localeOf } from "@/lib/portal/access";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const locale = localeOf(searchParams.get("locale"));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const failure = () => {
    const response = NextResponse.redirect(new URL("/" + locale + "/login?error=auth", origin));
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  };
  if (!code || !url || !key) return failure();
  const response = NextResponse.redirect(new URL(callbackPath(locale, searchParams.get("purpose")), origin));
  const { cookies } = await import("next/headers");
  const store = await cookies();
  const client = createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(values, headers) {
        for (const {name,value,options} of values) response.cookies.set(name,value,options);
        for (const [name,value] of Object.entries(headers)) response.headers.set(name,value);
      },
    },
  });
  try {
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (error) return failure();
  } catch { return failure(); }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

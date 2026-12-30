import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { NextRequest } from "next/server";

const intl = createMiddleware(routing);
export default async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const privateRoute = /^\/(?:fr\/|en\/|es\/)?(?:dashboard|admin|security|invitation|reset-password)(?:\/|$)/.test(path);
  if (!privateRoute) return intl(request);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const pending: { name: string; value: string; options: CookieOptions }[] = [];
  const responseHeaders: Record<string, string> = {};
  if (url && key) {
    const client = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookies, headers) {
          for (const cookie of cookies) {
            request.cookies.set(cookie.name, cookie.value);
            pending.push(cookie);
          }
          Object.assign(responseHeaders, headers);
        },
      },
    });
    // Refresh cookies only. Protected pages independently verify the account and its database role.
    try { await client.auth.getUser(); } catch { /* pages fail closed */ }
  }
  const response = intl(request);
  for (const cookie of pending) response.cookies.set(cookie.name, cookie.value, cookie.options);
  for (const [name,value] of Object.entries(responseHeaders)) response.headers.set(name,value);
  response.headers.set("Cache-Control","private, no-store");
  return response;
}
export const config = { matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"] };

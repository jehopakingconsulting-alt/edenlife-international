import {notifyContact} from "@/lib/edenMail";
import {countries} from "@/lib/portal/countries";
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { partner,organization,kind,first_name, last_name, email, phone, country, subject, message, website } = body ?? {};

    // Honeypot: silently accept automated submissions without storing them.
    if (typeof website === "string" && website.trim()) {
      return NextResponse.json({ success: true });
    }

    if (partner && (typeof organization!=="string" || !organization.trim() || organization.length>100 ||
      typeof kind!=="string" || !kind.trim() || kind.length>40 || !country ||
      subject!=="[PARTENARIAT] "+organization.trim()+" · "+kind)) {
      return NextResponse.json({error:"Invalid partnership"},{status:400});
    }
    if (
      (country!=null&&!countries.some(r=>r[0]===country)) ||
      typeof first_name !== "string" || !first_name.trim() || first_name.length > 80 ||
      typeof last_name !== "string" || !last_name.trim() || last_name.length > 80 ||
      typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      typeof message !== "string" || message.trim().length < 10 || message.length > 5000 ||
      (phone != null && (typeof phone !== "string" || phone.length > 40)) ||
      (subject != null && (typeof subject !== "string" || subject.length > 160))
    ) {
      return NextResponse.json({ error: "Please check the required fields and try again." }, { status: 400 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { error: "The contact service is not configured yet. Please use the published phone numbers or contact email." },
        { status: 503 }
      );
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Server Components may not permit cookie writes.
          }
        },
      },
    });

    const { error } = await supabase.from("contact_messages").insert({
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      email: email.trim().toLowerCase(),
      phone: typeof phone === "string" ? phone.trim() : null,
      country_iso: country??null,
      subject: typeof subject === "string" ? subject.trim() : null,
      message: message.trim(),
    });

    if (error) {
      return NextResponse.json({ error: "The message could not be stored. Please contact EDENLIFE directly." }, { status: 503 });
    }

    const delivery=await notifyContact(Boolean(partner),email.trim(),[
      first_name.trim()+" "+last_name.trim(),email.trim(),phone,country,subject,message.trim()
    ].filter(Boolean).join("\n"));
    return NextResponse.json({ success: true,delivery });
  } catch {
    return NextResponse.json({ error: "Invalid request. Please review the form and try again." }, { status: 400 });
  }
}

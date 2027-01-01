import mail from "@/lib/mailboxes.json";
import Link from "next/link";
import { portalCopy } from "@/lib/portal/copy";
import type { Locale } from "@/lib/portal/access";
import PortalLogout from "./PortalLogout";

export function PortalNotice({ locale, state }: { locale: Locale; state: "blocked" | "unavailable" }) {
  const t = portalCopy(locale);
  return <section className="mx-auto max-w-2xl px-6 py-20">
    <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">{t[state]}</h1>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Link href={"/" + locale} className="font-semibold text-blue-700">{t.home}</Link>
        <a href={"mailto:"+mail.support} className="break-all font-semibold text-blue-700 underline">{mail.support}</a>
        <PortalLogout locale={locale}/>
      </div>
    </div>
  </section>;
}

export function VisitorSpace({ locale }: { locale: Locale }) {
  const t = portalCopy(locale);
  const links = [["projects", t.projects], ["events", t.events], ["elearning", t.learning], ["actualites", locale === "fr" ? "Actualités" : locale === "es" ? "Noticias" : "News"]];
  return <section className="bg-slate-50 px-6 py-16">
    <div className="mx-auto max-w-5xl">
      <div className="rounded-3xl bg-[#07366d] p-8 text-white sm:p-12">
        <h1 className="text-3xl font-bold">{t.visitor}</h1>
        <p className="mt-4 max-w-2xl text-blue-100">{t.visitorBody}</p>
        <Link href={"/" + locale + "/login"} className="mt-6 inline-block rounded-xl bg-white px-5 py-3 font-bold text-[#07366d]">{t.login}</Link>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {links.map(([path,label]) => <Link key={path} href={"/" + locale + "/" + path} className="rounded-2xl border border-slate-200 bg-white p-6 font-semibold text-blue-800 hover:bg-blue-50">{label}</Link>)}
      </div>
    </div>
  </section>;
}

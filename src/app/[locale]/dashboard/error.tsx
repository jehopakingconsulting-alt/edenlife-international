"use client";
import {useLocale} from "next-intl";
import {localeOf} from "@/lib/portal/access";
import {portalCopy} from "@/lib/portal/copy";
import PortalLogout from "@/components/PortalLogout";
import mail from "@/lib/mailboxes.json";

export default function DashboardError(){
  const l=localeOf(useLocale()), t=portalCopy(l);
  return <section className="mx-auto min-h-[55vh] max-w-xl px-5 py-16 text-[#062e58]">
    <div className="rounded-2xl border border-slate-200 p-6 shadow-sm">
      <h1 role="alert" className="text-2xl font-bold">{t.unavailable}</h1>
      <div className="my-6 flex flex-wrap items-center gap-4">
        <button type="button" onClick={()=>window.location.reload()} className="rounded-xl bg-[#1267b1] px-4 py-3 font-bold text-white">
          {{fr:"Réessayer",en:"Try again",es:"Reintentar"}[l]}
        </button>
        <PortalLogout locale={l}/>
        <a href={"/"+l} className="underline">{t.home}</a>
      </div>
      <a className="break-all text-blue-700 underline" href={"mailto:"+mail.support}>{mail.support}</a>
    </div>
  </section>
}

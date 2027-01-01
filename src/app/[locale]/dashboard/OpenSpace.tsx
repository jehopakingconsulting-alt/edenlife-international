"use client";
import {useEffect} from "react";
import PortalLogout from "@/components/PortalLogout";
import {portalCopy} from "@/lib/portal/copy";
import type {Locale,Role} from "@/lib/portal/access";

export default function OpenSpace({locale,role,href}:{locale:Locale;role:Role;href:string}){
  const t=portalCopy(locale);
  useEffect(()=>{window.location.replace(href)},[href]);
  return <section className="mx-auto min-h-[55vh] max-w-2xl px-5 py-16 text-[#062e58]">
    <div className="rounded-2xl border border-slate-200 p-7 shadow-sm">
      <h1 className="text-2xl font-bold">{t[role]}</h1>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <a href={href} className="rounded-xl bg-[#1267b1] px-4 py-3 font-bold text-white">
          {{fr:"Ouvrir mon espace",en:"Open my dashboard",es:"Abrir mi espacio"}[locale]} →
        </a>
        <PortalLogout locale={locale}/>
        <a href={"/"+locale} className="underline">{t.home}</a>
      </div>
    </div>
  </section>
}

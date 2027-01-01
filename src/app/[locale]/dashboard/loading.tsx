"use client";
import {useLocale} from "next-intl";
import {useEffect,useState} from "react";
import {localeOf} from "@/lib/portal/access";
import {portalCopy} from "@/lib/portal/copy";
import PortalLogout from "@/components/PortalLogout";

export default function DashboardLoading(){
  const l=localeOf(useLocale()), t=portalCopy(l);
  const [slow,setSlow]=useState(false);
  useEffect(()=>{
    const timer=setTimeout(()=>setSlow(true),10000);
    return ()=>clearTimeout(timer);
  },[]);
  return <section className="mx-auto min-h-[55vh] max-w-xl px-5 py-16 text-[#062e58]">
    <div className="rounded-2xl border border-sky-100 bg-sky-50 p-6">
      <h1 role="status" className="text-xl font-bold">
        {{fr:"Ouverture de votre espace…",en:"Opening your dashboard…",es:"Abriendo su espacio…"}[l]}
      </h1>
      {slow&&<div className="mt-5 flex flex-wrap items-center gap-4">
        <button type="button" onClick={()=>window.location.reload()} className="rounded-xl bg-[#1267b1] px-4 py-3 font-bold text-white">
          {{fr:"Recharger",en:"Reload",es:"Recargar"}[l]}
        </button>
        <PortalLogout locale={l}/>
      </div>}
      <a className="mt-5 inline-block font-semibold underline" href={"/"+l}>{t.home}</a>
    </div>
  </section>
}

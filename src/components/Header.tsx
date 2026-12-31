"use client";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { institution, paths } from "./InstitutionNav";
import {localeOf} from "@/lib/portal/access";
import PortalLogout from "./PortalLogout";
import {ChevronDown} from "lucide-react";
import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { Menu, X, User } from "lucide-react";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { useAuth } from "./AuthProvider";
export function Header(){
 const t=useTranslations("nav"), locale=useLocale(); const [open,setOpen]=useState(false); const {user,profile}=useAuth();
 const labels=locale==="en"?["Mission","Fields","Projects","Archives","Media","Partnerships"]:locale==="es"?["Misión","Áreas","Proyectos","Archivos","Medios","Alianzas"]:["Mission","Domaines","Projets","Archives","Médias","Partenariats"];
 const joinLabel=locale==="en"?"Join us":locale==="es"?"Únase":"Nous rejoindre";
 const about=institution[localeOf(locale)];
 const entries=paths.map((path,i)=>[path,about[i+1]]);
 const toggle=useRef<HTMLButtonElement>(null);
 const extra=[["/partenaires",{fr:"Espace partenaires",en:"Partner hub",es:"Espacio de socios"}[localeOf(locale)]],["/contact",t("contact")],["/#newsletter",{fr:"Infolettre",en:"Newsletter",es:"Boletín"}[localeOf(locale)]]];
 entries.push(...extra);
 const menu=useRef<HTMLDetailsElement>(null);
 const account=useRef<HTMLDetailsElement>(null);
 function closeAccount(){if(account.current)account.current.open=false}
 function close(){if(menu.current)menu.current.open=false}
 useEffect(()=>{
   const outside=(e:Event)=>{if(!menu.current?.contains(e.target as Node))close();if(!account.current?.contains(e.target as Node))closeAccount()};
   document.addEventListener("pointerdown",outside);
   document.addEventListener("focusin",outside);
   return ()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("focusin",outside)};
 },[]);
 const links=[["/store","ELI STORE"],["/#domains",labels[1]],["/#projects",labels[2]],["/#archives",labels[3]],["/#media",labels[4]],["/#partnerships",labels[5]],["/#network",joinLabel]];
 const portalLabel=locale==="en"?"My space":locale==="es"?"Mi espacio":"Mon espace";
 const initials=profile?`${(profile.first_name as string)?.[0]||""}${(profile.last_name as string)?.[0]||""}`.toUpperCase():user?.email?.[0]?.toUpperCase()||"";
 return <header onKeyDown={e=>{if(open&&e.key==="Escape"){setOpen(false);toggle.current?.focus()}}} onClick={e=>{if((e.target as HTMLElement).closest("a"))setOpen(false)}} className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl"><div className="mx-auto max-w-7xl px-3 sm:px-5"><div className="flex h-[76px] items-center justify-between gap-2 sm:gap-4"><Link href="/" className="min-w-0 shrink rounded-lg bg-white py-1"><Image src="/logo-edenlife.png" alt="EDENLIFE International" width={158} height={64} loading="eager" fetchPriority="high" className="h-auto w-full max-w-[150px] object-contain sm:max-w-[158px]"/></Link><nav className="hidden items-center gap-3 2xl:gap-5 xl:flex">
 <details className="group relative" ref={menu} onKeyDown={e=>{
 if(e.key==="Escape"){close();menu.current?.querySelector("summary")?.focus()}
 }}>
 <summary className="flex cursor-pointer list-none items-center gap-1 py-3 text-[13px] font-bold text-slate-600 hover:text-[#1267b1] group-open:text-[#1267b1] [&::-webkit-details-marker]:hidden">{about[0]}<ChevronDown aria-hidden size={14} className="group-open:rotate-180"/></summary>
 <div className="absolute left-0 top-full w-56 rounded-xl border border-slate-100 bg-white p-2 shadow-lg">
 {entries.map(([href,label])=><Link key={href} href={href} onClick={close} className="block rounded-lg px-3 py-3 text-sm font-semibold text-[#082e5b] hover:bg-sky-50 focus-visible:bg-sky-50">{label}</Link>)}
 </div></details>
 {links.map(([href,label])=><Link key={label} href={href} className={href==="/store"?"rounded-lg bg-amber-300 px-2 py-2 text-xs font-black whitespace-nowrap text-blue-950":"text-[13px] font-bold text-slate-600 hover:text-[#1267b1]"}>{label}</Link>)}</nav><div className="flex shrink-0 items-center gap-1 sm:gap-3"><LanguageSwitcher/>{user?<details ref={account} className="group relative" onKeyDown={e=>{
   if(e.key==="Escape"){closeAccount();account.current?.querySelector("summary")?.focus()}
 }}>
 <summary aria-label={portalLabel} title={portalLabel} onClick={()=>setOpen(false)}
   className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full text-sm font-bold text-white bg-[#1267b1] hover:bg-[#084c88] group-open:ring-2 group-open:ring-sky-300 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
   {initials||<User aria-hidden size={19}/>}
 </summary>
 <div className="absolute -right-10 top-full mt-2 w-52 rounded-2xl border border-slate-200 bg-white p-2 text-sm shadow-xl sm:right-0">
   <a href={`/${locale}/dashboard`} onClick={closeAccount} className="flex min-h-11 items-center gap-2 rounded-xl px-3 font-semibold text-[#082e5b] hover:bg-sky-50 focus-visible:bg-sky-50"><User size={17} aria-hidden/>{portalLabel}</a>
   <PortalLogout locale={localeOf(locale)} compact/>
 </div>
 </details>:<Link href="/login" className="hidden text-sm font-semibold text-slate-600 sm:inline-flex">{t("login")}</Link>}<Link href="/donate" className="hidden rounded-full bg-[#1267b1] px-5 py-2.5 text-sm font-bold text-white sm:inline-flex">{t("donate")}</Link><button ref={toggle} aria-controls={open?"mobile-nav":undefined} onClick={()=>setOpen(!open)} className="rounded-xl p-2 text-slate-700 hover:bg-slate-100 xl:hidden" aria-label={locale==="en"?"Toggle menu":locale==="es"?"Abrir menú":"Ouvrir le menu"} aria-expanded={open}>{open?<X size={21}/>:<Menu size={21}/>}</button></div></div>{open&&<nav id="mobile-nav" className="max-h-[calc(100dvh-76px)] overflow-y-auto space-y-1 border-t border-slate-100 py-4 xl:hidden">{[...entries,...links,["/donate",t("donate")]].map(([href,label])=><Link key={label} href={href} onClick={()=>setOpen(false)} className="block rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-sky-50">{label}</Link>)}<Link href={user?"/dashboard":"/login"} onClick={()=>setOpen(false)} className="block rounded-xl px-4 py-3 font-semibold text-blue-700">{user?portalLabel:t("login")}</Link>{user&&<PortalLogout locale={localeOf(locale)} compact/>}</nav>}</div></header>;
}

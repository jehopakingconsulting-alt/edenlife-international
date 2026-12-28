"use client";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import Image from "next/image";
import { Menu, X, User } from "lucide-react";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { useAuth } from "./AuthProvider";
export function Header(){
 const t=useTranslations("nav"), locale=useLocale(); const [open,setOpen]=useState(false); const {user,profile}=useAuth();
 const labels=locale==="en"?["Mission","Fields","Projects","Archives","Media","Partnerships"]:locale==="es"?["Misión","Áreas","Proyectos","Archivos","Medios","Alianzas"]:["Mission","Domaines","Projets","Archives","Médias","Partenariats"];
 const links=[["/#mission",labels[0]],["/#domains",labels[1]],["/#projects",labels[2]],["/#archives",labels[3]],["/#media",labels[4]],["/#partnerships",labels[5]]];
 const visitorLabel=locale==="en"?"Visitor space":locale==="es"?"Espacio visitante":"Espace visiteur";
 const portalLabel=locale==="en"?"My space":locale==="es"?"Mi espacio":"Mon espace";
 const initials=profile?`${(profile.first_name as string)?.[0]||""}${(profile.last_name as string)?.[0]||""}`.toUpperCase():user?.email?.[0]?.toUpperCase()||"";
 return <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl"><div className="mx-auto max-w-7xl px-5"><div className="flex h-[76px] items-center justify-between gap-4"><Link href="/" className="shrink-0 rounded-lg bg-white py-1"><Image src="/logo-edenlife.png" alt="EDENLIFE International" width={205} height={64} priority className="h-14 w-auto object-contain"/></Link><nav className="hidden items-center gap-5 xl:flex">{links.map(([href,label])=><Link key={label} href={href} className="text-[13px] font-bold text-slate-600 hover:text-[#1267b1]">{label}</Link>)}</nav><div className="flex items-center gap-3"><LanguageSwitcher/>{user?<Link href="/dashboard" className="hidden items-center text-sm font-semibold text-slate-600 sm:inline-flex"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1267b1] text-xs font-bold text-white">{initials||<User size={16}/>}</span></Link>:<Link href="/login" className="hidden text-sm font-semibold text-slate-600 sm:inline-flex">{t("login")}</Link>}<Link href="/donate" className="hidden rounded-full bg-[#1267b1] px-5 py-2.5 text-sm font-bold text-white sm:inline-flex">{t("donate")}</Link><button onClick={()=>setOpen(!open)} className="rounded-xl p-2 text-slate-700 hover:bg-slate-100 xl:hidden" aria-label={locale==="en"?"Toggle menu":locale==="es"?"Abrir menú":"Ouvrir le menu"} aria-expanded={open}>{open?<X size={21}/>:<Menu size={21}/>}</button></div></div>{open&&<nav className="space-y-1 border-t border-slate-100 py-4 xl:hidden">{links.map(([href,label])=><Link key={label} href={href} onClick={()=>setOpen(false)} className="block rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-sky-50">{label}</Link>)}<Link href={user?"/dashboard":"/login"} onClick={()=>setOpen(false)} className="block rounded-xl px-4 py-3 font-semibold text-blue-700">{user?portalLabel:t("login")}</Link><Link href="/dashboard/visitor" onClick={()=>setOpen(false)} className="block rounded-xl px-4 py-3 font-semibold text-blue-700">{visitorLabel}</Link></nav>}</div></header>;
}

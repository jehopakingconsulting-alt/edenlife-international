"use client";
import {usePathname} from "next/navigation";
import mail from "@/lib/mailboxes.json";
import type {Locale} from "@/lib/portal/access";

type Service=keyof typeof mail;
const labels:Record<Locale,Record<Service|"title",string>>={
 fr:{title:"Écrire à un service",contact:"Renseignements généraux",direction:"Direction générale",adhesion:"Adhésions et candidatures",partenaires:"Partenariats",support:"Assistance technique",administration:"Administration",infolettre:"Infolettre"},
 en:{title:"Email a department",contact:"General inquiries",direction:"Executive office",adhesion:"Membership and applications",partenaires:"Partnerships",support:"Technical support",administration:"Administration",infolettre:"Newsletter"},
 es:{title:"Escribir a un departamento",contact:"Consultas generales",direction:"Dirección general",adhesion:"Afiliación y solicitudes",partenaires:"Alianzas",support:"Soporte técnico",administration:"Administración",infolettre:"Boletín"}
};

const byPage:Record<string,Service>={
 register:"adhesion",ambassadors:"adhesion","collabo-pasteurs":"adhesion",
 login:"support","reset-password":"support",security:"support",elearning:"support",invitation:"support",
 "qui-sommes-nous":"direction",vision:"direction",projects:"partenaires",
 certificates:"administration",admin:"administration",donate:"administration",
 store:"contact",events:"contact",media:"contact",gallery:"contact",blog:"contact",actualites:"contact",
 dashboard:"support","dashboard/adhesions":"adhesion","dashboard/command":"direction",
 "dashboard/governance":"direction","dashboard/office":"administration","dashboard/personnel":"administration"
};
export function ServiceEmail({locale}:{locale:Locale}){
 const path=usePathname().split("/").slice(2);
 const service=byPage[path.slice(0,2).join("/")]??byPage[path[0]];
 if(!service)return null;
 return <aside className="flex flex-wrap justify-center gap-x-3 gap-y-1 bg-sky-50 px-4 py-5 text-sm text-blue-950">
  <strong>{labels[locale][service]}</strong>
  <a className="break-all underline underline-offset-4" href={"mailto:"+mail[service]}>{mail[service]}</a>
 </aside>;
}
export function Directory({locale,full=false}:{locale:Locale;full?:boolean}){
 const t=labels[locale];
 const links=<ul className={full?"space-y-3":"mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"}>
  {(Object.keys(mail) as Service[]).map(key=><li key={key}>
   <strong className="block">{t[key]}</strong>
   <a className="inline-block break-all py-1 underline underline-offset-4" href={"mailto:"+mail[key]}>{mail[key]}</a>
  </li>)}
 </ul>;
 return full?<section className="rounded-3xl border border-slate-200 bg-white p-7 text-sm text-blue-950">
  <h2 className="mb-4 text-xl font-bold">{t.title}</h2>{links}
 </section>:<details className="mt-8 border-t border-white/20 pt-4">
  <summary className="cursor-pointer py-2 font-bold text-sky-200">{t.title}</summary>{links}
 </details>;
}

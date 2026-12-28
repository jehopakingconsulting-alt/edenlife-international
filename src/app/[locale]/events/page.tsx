import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CalendarDays, MapPin, Video, ClipboardList, ArrowRight } from "lucide-react";

const copy = {
 fr:{eyebrow:"AGENDA INSTITUTIONNEL",title:"Rencontres, formations et actions de terrain.",body:"EDENLIFE organise et accompagne des activités qui mobilisent les communautés, les partenaires et les compétences locales.",note:"Le calendrier public sera alimenté après validation des dates, lieux, modalités d’inscription et responsables de chaque activité. Aucune date ni disponibilité fictive n’est publiée.",items:["Formations et ateliers de renforcement des capacités","Rencontres institutionnelles et conférences","Missions communautaires et actions de terrain","Forums culturels et initiatives jeunesse"],cta:"Proposer une activité",contact:"Contacter EDENLIFE"},
 en:{eyebrow:"INSTITUTIONAL CALENDAR",title:"Meetings, training and field initiatives.",body:"EDENLIFE organizes and supports activities that bring together communities, partners and local expertise.",note:"The public calendar will be populated only after dates, locations, registration details and activity leads have been verified. No fictional dates or availability are published.",items:["Training and capacity-building workshops","Institutional meetings and conferences","Community missions and field activities","Cultural forums and youth initiatives"],cta:"Propose an activity",contact:"Contact EDENLIFE"},
 es:{eyebrow:"AGENDA INSTITUCIONAL",title:"Encuentros, formación y acciones comunitarias.",body:"EDENLIFE organiza y acompaña actividades que reúnen a comunidades, socios y capacidades locales.",note:"El calendario público se actualizará después de verificar fechas, lugares, inscripciones y responsables. No se publican fechas ni disponibilidades ficticias.",items:["Formación y talleres de fortalecimiento de capacidades","Encuentros institucionales y conferencias","Misiones comunitarias y acciones sobre el terreno","Foros culturales e iniciativas juveniles"],cta:"Proponer una actividad",contact:"Contactar con EDENLIFE"}
} as const;

export default async function EventsPage(){
 const locale=await getLocale(); const t=copy[locale as keyof typeof copy]??copy.fr;
 return <main className="bg-slate-50">
  <section className="bg-[linear-gradient(120deg,#062b58,#1267b1)] px-6 py-20 text-white"><div className="mx-auto max-w-5xl">
   <p className="text-xs font-bold uppercase tracking-[.2em] text-sky-200">{t.eyebrow}</p><h1 className="mt-5 max-w-4xl text-4xl font-extrabold leading-tight sm:text-6xl">{t.title}</h1><p className="mt-7 max-w-3xl text-lg leading-8 text-blue-50">{t.body}</p>
   <div className="mt-9 flex flex-wrap gap-3"><Link href="/contact" className="rounded-full bg-white px-6 py-3.5 text-sm font-bold text-[#07366d]">{t.cta}<ArrowRight className="ml-2 inline" size={16}/></Link><Link href="/contact" className="rounded-full border border-white/50 px-6 py-3.5 text-sm font-bold">{t.contact}</Link></div>
  </div></section>
  <section className="mx-auto max-w-6xl px-6 py-14"><div className="grid gap-4 md:grid-cols-2">{t.items.map((item,i)=>{const Icon=[CalendarDays,ClipboardList,MapPin,Video][i];return <article key={item} className="rounded-2xl border border-slate-200 bg-white p-6"><Icon className="text-blue-700" size={26}/><h2 className="mt-4 font-bold text-slate-900">{item}</h2></article>})}</div>
   <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm leading-7 text-amber-950">{t.note}</div>
  </section>
 </main>;
}
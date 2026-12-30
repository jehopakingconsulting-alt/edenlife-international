import CountryPicker from "@/components/CountryPicker";
import Link from "next/link";
import {ArrowUpRight,ChartNoAxesCombined,UsersRound,ClipboardCheck,Files,Church,Images,Mail,KeyRound} from "lucide-react";
import type {Locale} from "@/lib/portal/access";
import type {Priorities} from "@/lib/portal/dc08k";
const labels={
 fr:["Mon espace de travail","Période","Afficher","Pilotage institutionnel","Personnel et mandats","Obligations mensuelles","Rapports","Collabo Pasteurs","Centre de médias privé","Communication interne","Activer un mandat","Reçus","Manquants","En retard","À examiner","Non lues","Corrections","Mandats actifs","Demandes en attente","Départements","Modération","Rapports territoriaux et ambassadeurs","Rapports institutionnels","Annonces et invitations","Notifications","Pays du pilotage et des commissions","Certains indicateurs sont indisponibles. Réessayez plus tard.","Suivi du mois · tous vos périmètres autorisés","Médias et invitations personnelles","Configurer la double authentification","Autorisations non vérifiées. Reconnectez-vous.","Sécurité"],
 en:["My workspace","Period","Apply","Institutional overview","Staff and appointments","Monthly obligations","Reports","Pastor network","Private media center","Internal communication","Activate an appointment","Received","Missing","Late","Awaiting review","Unread","Corrections","Active appointments","Pending applications","Departments","Moderation","Territorial and ambassador reports","Institutional reports","Announcements and invitations","Notifications","Country for oversight and commissions","Some indicators are unavailable. Try again later.","Monthly overview · all authorized areas","Media and personal invitations","Set up two-factor authentication","Permissions unavailable. Please sign in again.","Security"],
 es:["Mi espacio de trabajo","Período","Aplicar","Gestión institucional","Personal y mandatos","Obligaciones mensuales","Informes","Pastores colaboradores","Centro de medios privado","Comunicación interna","Activar un mandato","Recibidos","Faltantes","Atrasados","Por revisar","Sin leer","Correcciones","Mandatos activos","Solicitudes pendientes","Departamentos","Moderación","Informes territoriales y de embajadores","Informes institucionales","Anuncios e invitaciones","Notificaciones","País de supervisión y comisiones","Algunos indicadores no están disponibles. Inténtelo más tarde.","Resumen mensual · todos los ámbitos autorizados","Medios e invitaciones personales","Configurar la autenticación de dos factores","Permisos no verificados. Vuelva a iniciar sesión.","Seguridad"]
};
export default function InstitutionDesk({locale,data:d}:{locale:Locale;data:Priorities}){
 const t=labels[locale],root="/"+locale+"/dashboard/";
 if(!d)return <p role="alert">{t[30]}</p>;
 const monthly="?month="+d.month;
 const geo=monthly+(!d.personal&&d.country?"&country="+d.country.id:"");
 const n=(v?:number|null)=>v==null?"—":v.toLocaleString(locale);
 const detail=(label:number,v?:number|null)=>t[label]+" · "+n(v);
 const field="mt-1 block min-h-11 w-full min-w-0 max-w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900";
 function tile(title:number,Icon:typeof Images,links:[string,string][],description?:string){
  return <article className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
   <div className="mb-2 flex items-center gap-3"><Icon aria-hidden className="shrink-0 text-sky-700" size={22}/><h3 className="text-lg font-bold text-[#07366d]">{t[title]}</h3></div>
   {description&&<p className="mb-3 text-sm text-slate-600">{description}</p>}
   <div className="mt-auto">{links.map(([path,label])=><Link key={path} prefetch={false} href={path.startsWith("/")?path:root+path} className="flex min-h-11 items-center justify-between gap-2 border-t border-slate-100 py-2 text-sm font-semibold text-blue-800 hover:underline focus-visible:outline-2">{label}<ArrowUpRight aria-hidden size={17} className="shrink-0"/></Link>)}</div>
  </article>;
 }
 const work=!d.personal&&(d.checkpoint||d.institutional||d.territorial||d.pilot);
 const stats=!d.personal&&d.totals;
 const reports:[string,string][]=[];
 if(!d.personal&&d.territorial)reports.push(["territorial-reports"+monthly,t[21]]);
 if(!d.personal&&d.institutional)reports.push(["institutional-reports"+monthly,t[22]]);
 return <section id="workspace" aria-labelledby="desk-title" className="min-w-0 scroll-mt-24 space-y-4 [overflow-wrap:anywhere]">
 <div className="flex flex-wrap items-end justify-between gap-4">
 <h2 id="desk-title" className="text-2xl font-bold text-[#07366d]">{t[0]}</h2>
 {work&&!d.personal&&<form action="#workspace" className="flex min-w-0 flex-wrap items-end gap-3 text-sm font-semibold">
 <label className="min-w-0 max-w-full">{t[1]}<input className={field} type="month" name="month" defaultValue={d.month} min="2000-01" max="2100-12" required/></label>
 {d.countries.length>1&&<label className="min-w-0 max-w-full">{t[25]}<CountryPicker locale={locale} areas={d.countries} initial={d.country?.id} key={d.country?.id} required/></label>}
 <button className="min-h-11 rounded-lg bg-[#07366d] px-5 text-white">{t[2]}</button></form>}</div>
 {d.partial&&<p role="status" className="rounded-lg bg-amber-50 p-3 text-amber-950">{t[26]}</p>}
 {stats&&<div className="rounded-2xl bg-[#072f5e] p-5 text-white"><p className="text-sm font-semibold text-sky-100">{t[27]} · {d.month}</p>
 <dl className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">{[stats.received,stats.missing,stats.late,stats.awaiting_review].map((v,i)=><div key={i}><dt className="text-sm">{t[11+i]}</dt><dd className={"text-2xl font-bold "+(i&&v?"text-amber-300":"")}>{n(v)}{!i&&" / "+n(stats.expected)}</dd></div>)}</dl></div>}
 <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
 {!d.personal&&d.pilot&&tile(3,ChartNoAxesCombined,[["pilotage"+geo,t[3]]],d.country?.name)}
 {tile(!d.personal&&d.canManage?4:31,!d.personal&&d.canManage?UsersRound:KeyRound,[["governance"+geo,!d.personal&&d.canManage?t[4]:t[10]],...(d.personal?[["/"+locale+"/security",t[29]] as [string,string]]:[])],!d.personal&&d.canManage?detail(17,d.appointments):undefined)}
 {!d.personal&&d.checkpoint&&tile(5,ClipboardCheck,[["checkpoint"+monthly,"EDENLIFE CHECKPOINT"]],detail(16,d.totals?.correction_requested))}
 {reports.length>0&&tile(6,Files,reports,!d.personal&&d.institutional?t[22]+" · "+detail(16,d.correction):undefined)}
 {!d.personal&&d.country&&tile(7,Church,[["governance"+geo+"#pastors",d.country.name]],detail(19,d.departments)+" · "+detail(18,d.waiting))}
 {tile(8,Images,[["media",d.moderator?t[20]:t[8]]],!d.personal&&d.moderator?detail(14,d.pending):undefined)}
 {!d.personal&&d.checkpoint&&tile(9,Mail,[["checkpoint"+monthly+"#notifications",t[24]],["checkpoint"+monthly+"#announcements",t[23]]],detail(15,d.unread))}
 </div></section>
}

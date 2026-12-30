import Link from "next/link";
import type {Staff} from "@/lib/portal/dc08n";
import type {Locale} from "@/lib/portal/access";
import {roles,duty,deliverable,type FileView} from "@/lib/portal/dc09a";
import {CardControl} from "./Controls";
const copy={
 fr:["Fiches de fonction","Propositions à valider par la direction. Ces fiches ne confèrent aucun droit.","Préparer la lettre de nomination","Suivi des rapports · 12 derniers mois","Attendus","Remis","Remis à temps","En retard, non remis","Aucune obligation enregistrée sur cette période.","Décisions du mandat","Clôturées","En cours","En retard à traiter","Échéance","Remise","Émissions de carte","Sans remise"],
 en:["Role descriptions","Proposals for management review. These descriptions grant no permissions.","Prepare appointment letter","Reports · last 12 months","Expected","Submitted","On time","Overdue, not submitted","No recorded obligations for this period.","Assignment decisions","Closed","Open","Overdue action","Due","Submitted","Cards issued","Not submitted"],
 es:["Fichas de funciones","Propuestas pendientes de validación. Estas fichas no otorgan permisos.","Preparar carta de nombramiento","Informes · últimos 12 meses","Esperados","Entregados","A tiempo","Vencidos sin entregar","No hay obligaciones registradas en este período.","Decisiones del mandato","Cerradas","En curso","Acciones vencidas","Vencimiento","Entrega","Tarjetas emitidas","Sin entrega"]
};
const panel="rounded-2xl border border-slate-200 bg-white p-5";
export function Catalog({locale,names}:{locale:Locale;names:string[]}){
 const t=copy[locale];
 return <details className={panel}><summary className="cursor-pointer font-bold text-blue-950">{t[0]} · {roles.length}</summary><p className="my-3 text-sm">{t[1]}</p>
 {["international","national","independent","commission","level1","level2","level3"].map((scope,i)=><details key={scope} className="border-t py-3">
 <summary className="cursor-pointer font-semibold">{names[i]} · {roles.filter(r=>r.scope===scope).length}</summary>
 {roles.filter(r=>r.scope===scope).map(r=><section key={r.code} className="my-3 rounded-lg bg-slate-50 p-3"><h3 className="font-semibold" lang="fr">{r.code} · {r.title_fr}</h3><p>{duty(r.code,locale)}</p></section>)}</details>)}
 <p>{deliverable(locale)}</p></details>
}
export function Profile({locale,card,file}:{locale:Locale;card:Staff;file:FileView}){
 const t=copy[locale],r=file.reports;
 const date=(s:string)=>new Date(s).toLocaleDateString(locale,{dateStyle:"medium",timeZone:"UTC"});
 function metrics(values:number[],offset:number){
 return <dl className="my-4 grid gap-2 sm:grid-cols-2">{values.map((v,i)=><div key={i} className="rounded-xl bg-sky-50 p-3"><dt className="text-sm">{t[offset+i]}</dt><dd className="text-2xl font-bold text-blue-950">{v}</dd></div>)}</dl>
 }
 return <>
 <div className={panel}><p className="mb-2 text-sm">{t[15]} · {file.issues}</p>
 {(file.ticket||file.dg)&&<CardControl key={file.ticket??"new"} locale={locale} badge={card.badge} ticket={file.ticket}/>}</div>
 <section className={panel}><h2 className="text-xl font-bold">{t[0]} · {card.position_code}</h2><p className="my-2 text-sm text-slate-600">{t[1]}</p><p>{duty(card.position_code,locale)}</p><p className="my-3">{deliverable(locale)}</p>
 <Link className="font-semibold text-blue-900 underline" href={"/"+locale+"/dashboard/office?badge="+card.badge+"&template=NOM"}>{t[2]} →</Link></section>
 <section className={panel}><h2 className="text-xl font-bold">{t[3]}</h2>
 {r.length?metrics([r.length,r.filter(x=>x.sent).length,r.filter(x=>x.sent&&!x.late).length,r.filter(x=>!x.sent&&x.late).length],4):<p className="py-3">{t[8]}</p>}
 {r.map(x=><div className="border-t py-2 text-sm" key={x.period}><b>{x.period.slice(0,7)}</b> · {t[13]} {date(x.due)} UTC <span className={x.late?"font-bold text-amber-900":""}>· {x.sent?t[14]+" "+date(x.sent)+" UTC":t[16]} {x.late?"⚠":""}</span></div>)}
 <h2 className="mt-5 text-xl font-bold">{t[9]}</h2>{metrics(file.decisions,10)}</section>
 </>
}

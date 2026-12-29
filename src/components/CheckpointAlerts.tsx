import Link from "next/link";
import type {Locale} from "@/lib/portal/access";
import type {Context,Metrics} from "@/lib/portal/dc08d-model";
import {alerts} from "@/lib/portal/dc08l";
const text={
 fr:["Alertes par poste","Département","Région","Secteur","Ambassadeur","En retard","À corriger","À examiner","À approuver","Rejetés","Autres","Aucune alerte dans ce périmètre."],
 en:["Alerts by position","Department","Region","Sector","Ambassador","Late","Needs correction","Review","Approve","Rejected","Other","No alerts in this scope."],
 es:["Alertas por cargo","Departamento","Región","Sector","Embajador","Atrasados","Corregir","Revisar","Aprobar","Rechazados","Otros","Sin alertas en este ámbito."]
};
export default function CheckpointAlerts({rows,scope,locale,month}:{rows:Metrics[];scope:Context;locale:Locale;month:string}){
 const t=text[locale],work=alerts(rows);
 const areas=new Map(scope.units.map(u=>[u.id,u]));
 return <section className="rounded-2xl border border-slate-200 bg-white p-5">
 <h2 className="text-xl font-bold text-blue-950">{t[0]} · {work.length}</h2>
 {!work.length&&<p className="mt-2">{t[11]}</p>}
 {[1,2,3,4,10].map(level=>{
 const items=work.filter(({row})=>{
  const n=areas.get(row.unit_id)?.level;
  return level===(row.position_code==="AMB"?4:n&&[1,2,3].includes(n)?n:10);
 });
 return items.length?<details key={level} className="mt-3 rounded-xl border bg-slate-50 p-3">
 <summary className="cursor-pointer py-1 font-semibold">{t[level]} · {items.length}</summary>
 {items.map(({row,counts})=><Link prefetch={false} className="flex flex-wrap gap-3 border-t py-3" key={row.unit_id+row.position_code} href={"/"+locale+"/dashboard/checkpoint?"+new URLSearchParams({country:row.country_id,unit:row.unit_id,month,position:row.position_code})+"#metrics"}>
 <strong className="text-blue-900 underline">{areas.get(row.unit_id)?.name??"—"} · {row.position_code}</strong>
 {counts.map((c,i)=>c>0?<span className="text-sm font-medium text-amber-900" key={i}>{t[i+5]} · {c}</span>:null)}</Link>)}
 </details>:null;
 })}
 </section>;
}

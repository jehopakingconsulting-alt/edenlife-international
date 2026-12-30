import CountryPicker from "@/components/CountryPicker";
import {identityPreview} from "@/lib/portal/dc08m";
import ExecutiveMap from "@/components/ExecutiveMap";
import {rows,words as labels,decisions,type Row} from "@/lib/portal/dc08l";
import PrivateFiles from "@/components/PrivateFiles";
import Link from "next/link";
import {redirect} from "next/navigation";
import {getPortalContext} from "@/lib/portal/server";
import {portalPath,localeOf} from "@/lib/portal/access";
import {validMonth,uuid} from "@/lib/portal/dc08d-model";
import {overview, type Office,type Region,type Report} from "@/lib/portal/dc08h";
import MfaPanel from "@/components/MfaPanel";
import Seats,{type Seat} from "./Seats";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false}};
const words={
 fr:["Pilotage institutionnel","Mon espace","Périmètre indisponible","Pays","Mois","Actualiser","Rapports territoriaux reçus","Dossiers à traiter","Pasteurs admis","Suivi mensuel","Mandats en retard sans dépôt","Retours en correction","Rapports institutionnels","Rapports manquants","Retards, dépôts tardifs inclus","Commissions départementales","À traiter","Admis","Postes territoriaux","Unité","Nominations et commissions","Aucune obligation territoriale enregistrée pour ce mois.","Données incomplètes. Réessayez.","Échéances institutionnelles du pays et du CA selon vos droits","Objectif","Rapports territoriaux","Actualisation à chaque ouverture","Aucun poste configuré","Le volume des demandes est actuel, indépendamment du mois choisi."],
 en:["Institutional oversight","My workspace","Scope unavailable","Country","Month","Refresh","Territorial reports received","Pending applications","Pastors admitted","Monthly review","Overdue appointments without a submission","Corrections requested","Institutional reports","Missing reports","Late, including late filings","Departmental commissions","Pending","Admitted","Territorial positions","Unit","Appointments and commissions","No territorial obligations recorded this month.","Incomplete data. Retry.","Country and board deadlines within your scope","Goal","Territorial reports","Refreshed on each visit","No positions configured","Applications reflect current totals regardless of month."],
 es:["Gestión institucional","Mi espacio","Ámbito no disponible","País","Mes","Actualizar","Informes territoriales recibidos","Solicitudes pendientes","Pastores admitidos","Seguimiento mensual","Mandatos vencidos sin informe","Correcciones solicitadas","Informes institucionales","Informes pendientes","Retrasos, incluidas entregas tardías","Comisiones departamentales","Pendientes","Admitidos","Cargos territoriales","Unidad","Nombramientos y comisiones","No hay obligaciones territoriales registradas este mes.","Datos incompletos. Inténtelo de nuevo.","Plazos nacionales y del consejo según sus permisos","Meta","Informes territoriales","Se actualiza en cada visita","Sin cargos configurados","Las solicitudes reflejan las cifras actuales sin importar el mes."]
};
type Area={id:string;name:string};
type Invitation={slot_id:string;invite_id:string;recipient_id:string;used_at:string|null;revoked_at:string|null;expires_at:string};
const card="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6";
const field="mt-1 block w-full min-w-0 rounded-lg border border-slate-300 bg-white p-2";
export default async function Pilotage({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<Record<string,string|undefined>>}){
 const locale=localeOf((await params).locale),t=words[locale],query=await searchParams,ctx=await getPortalContext();
 if(ctx.state==="visitor")redirect("/"+locale+"/login");
 if(ctx.state==="mfa")return <MfaPanel locale={locale}/>;
 const denied=<p className={card} role="alert">{t[2]}</p>;
 if(ctx.state!=="allowed")return denied;
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.sub!==ctx.userId)return denied;
 if(claims.data.claims.aal!=="aal2")return <MfaPanel locale={locale}/>;
 const db=ctx.supabase,root="/"+locale+"/dashboard/";
 const now=new Date();
 const month=validMonth(query.month)?query.month:new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-1,1)).toISOString().slice(0,7);
 const p_period=month+"-01";
 const [scope,local,assigned]=await Promise.all([db.rpc("dc08e_context"),db.from("dc08_countries").select("id,name"),db.rpc("dc08e_my_appointments")]);
 if(scope.error||local.error||assigned.error)return denied;
 const supervised=scope.data.countries as Area[];
 const countries=[...new Map<string,Area>([...supervised,...(local.data??[])].map(c=>[c.id,c])).values()];
 const country=query.country??countries.find(c=>c.name==="Haïti")?.id??supervised[0]?.id??countries[0]?.id;
 if(!uuid(country)||!countries.some(c=>c.id===country))return denied;
 const audit=await db.from("dc08_audit").select("id").eq("country_id",country).eq("action","delegate").limit(1);
 const issuer=scope.data.dg===true||(!audit.error&&!!audit.data?.length&&["coordinator","administrator"].includes(ctx.role));
 const supervisor=supervised.some(c=>c.id===country);
 if(!issuer&&!supervisor)return denied;
 const [offices,metrics,reports,units]=await Promise.all([
  supervisor?db.rpc("dc08f_dashboard",{p_period}):null,
  supervisor?db.rpc("dc08e_pastor_metrics",{p_country:country}):null,
  supervisor?db.rpc("dc08e_report_overview",{p_country:country,p_period}):null,
  issuer?db.from("dc08_units").select("id,name,level").eq("country_id",country).order("level").order("name"):null
 ]);
 const l=labels[locale];
 const journal=issuer?await db.from("dc08_audit").select("action,happened_at").eq("country_id",country).order("happened_at",{ascending:false}).limit(20):null;
 let failed=[offices,metrics,reports,units].some(x=>x?.error||(x?.data?.length??0)>=1000);
 let indicators:Row[]=[];
 if(supervisor&&!failed){
  try{indicators=rows(reports?.data??[],metrics?.data??[])}catch{failed=true}
 }
 const totals=overview((metrics?.data??[]) as Region[],(reports?.data??[]) as Report[],(offices?.data??[]) as Office[],country);
 const unit=units?.data?.find(u=>u.id===query.unit)?.id??units?.data?.[0]?.id;
 const seats:Seat[]=[];
 let seatError=!!units?.error;
 if(issuer&&unit){
  const [slots,titles,invites]=await Promise.all([
   db.from("dc08_slots").select("id,position_code").eq("unit_id",unit).order("position_code"),
   db.from("dc08_positions").select("code,title_fr"),
   db.rpc("dc08_list_invites",{p_country:country})
  ]);
  const active=slots.data?.length?await db.from("dc08_mandates").select("id,slot_id,user_id").in("slot_id",slots.data.map(x=>x.id)).is("revoked_at",null):null;
  seatError=!!(slots.error||titles.error||invites.error||active?.error||(invites.data?.length??0)>=1000);
  for(const s of slots.data??[]){
   const m=active?.data?.find(x=>x.slot_id===s.id);
   const i=(invites.data as Invitation[]??[]).find(x=>x.slot_id===s.id&&!x.used_at&&!x.revoked_at&&Date.parse(x.expires_at)>now.getTime());
   seats.push({id:m?.id??i?.invite_id??s.id,code:s.position_code,title:titles.data?.find(x=>x.code===s.position_code)?.title_fr??"",kind:m?"mandate":i?"invite":"issue",user:m?.user_id??i?.recipient_id,expires:i?.expires_at});
  }
 }
 const link=(page:string,u?:string)=>root+page+"?"+new URLSearchParams({country,month,...(u?{unit:u}:{})});
 const number=(n:number)=>n.toLocaleString(locale);
 const roles=(assigned.data as {code:string;is_active:boolean;country_id:string|null}[]).filter(x=>x.is_active&&(!x.country_id||x.country_id===country)).map(x=>x.code);
 const institutional=link("institutional-reports");
 return <main className="min-h-screen bg-slate-50 px-3 py-6 text-slate-900 sm:px-6"><div className="mx-auto max-w-6xl space-y-5 [overflow-wrap:anywhere]">
 <header className="rounded-3xl bg-[#07366d] p-5 text-white sm:p-8">
 <p className="text-sm font-bold tracking-wide text-amber-200">{["EDENLIFE International",scope.data.dg?"DG":"",...roles].filter(Boolean).join(" · ")}</p>
 <h1 className="my-3 text-3xl font-bold sm:text-4xl">{t[0]}</h1>
 <nav className="flex flex-wrap gap-4 text-sm underline"><Link href={portalPath(locale,ctx.role)}>{t[1]}</Link><Link href={link("governance")}>{t[20]}</Link><Link href={institutional}>{t[12]}</Link><Link href={link("territorial-reports")}>{t[25]}</Link></nav></header>
 {identityPreview()&&(issuer||supervisor)&&<Link className="block rounded-xl border bg-white p-4 font-bold text-blue-900" href={"/"+locale+"/dashboard/territories"+(country?"?country="+country:"")}>{({fr:"Organisation territoriale",en:"Territorial organization",es:"Organización territorial"})[locale]} →</Link>}
 <form className={card+" grid items-end gap-3 sm:grid-cols-3"}>
 <label className="min-w-0">{t[3]}<CountryPicker locale={locale} areas={countries} initial={country} key={country} required/></label>
 <label className="min-w-0">{t[4]}<input className={field} name="month" type="month" required defaultValue={month}/></label>
 <button className="rounded-xl bg-blue-900 p-3 font-bold text-white">{t[5]}</button></form>
 {failed&&<p role="alert" className={card}>{t[22]}</p>}
 {supervisor&&!failed&&<>
 {indicators.length>0&&<ExecutiveMap key={month+country} locale={locale} country={country} month={month} list={indicators}/>}
 <div className="grid gap-3 sm:grid-cols-3">
 {reports?.data?.length>0&&<section className={card}><h2>{t[6]}</h2><strong className="text-3xl text-blue-900">{number(totals.received)} / {number(totals.expected)}</strong>{!totals.expected&&<p>{t[21]}</p>}</section>}
 {!!totals.regions.length&&<><section className={card}><h2>{t[7]}</h2><strong className="text-3xl text-amber-800">{number(totals.queue)}</strong></section>
 <section className={card}><h2>{t[8]}</h2><strong className="text-3xl text-teal-800">{number(totals.approved)}</strong><p>{t[24]} · {number(totals.goal)}</p></section></>}</div>
 {!!(offices?.data?.length||reports?.data?.length)&&<section className={card}><h2 className="text-xl font-bold">{t[9]} · {month}</h2><p className="text-sm text-slate-600">{t[26]}</p>
 {!!offices?.data?.length&&<><p className="mt-4 font-medium">{t[23]}</p>
 {[totals.pending,totals.corrections].map((list,i)=><div key={i} className="mt-3"><strong>{t[10+i]} · {list.length}</strong><div className="flex flex-wrap gap-2">{list.map(x=><Link key={x.scope+x.code} href={institutional} className="rounded-lg bg-amber-50 p-2 text-amber-950 underline">{x.scope} · {x.code} · {new Date(x.due_at).toLocaleDateString(locale,{timeZone:"UTC"})} UTC</Link>)}</div></div>)}</>}
 {!!reports?.data?.length&&<div className="mt-4 border-t pt-3"><strong>{t[13]} · {totals.missing} / {t[14]} · {totals.late}</strong>
 {totals.review.map(r=><Link className="mt-2 block underline" key={r.unit_id} href={link("governance",r.unit_id)}>{r.unit_name} · {t[13]} {r.missing} · {t[14]} {r.late}</Link>)}</div>}</section>}
 {!!totals.regions.length&&<section className={card}><h2 className="text-xl font-bold">{t[15]}</h2><p className="mb-4 text-sm">{t[28]}</p>
 <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{totals.regions.map(x=><Link key={x.unit_id} href={link("governance",x.unit_id)} className="rounded-xl border p-4 hover:bg-blue-50"><strong>{x.unit_name} →</strong><p>{t[16]} · {x.waiting}</p><p>{t[17]} · {x.approved} / {x.goal}</p><progress aria-label={x.unit_name+" "+t[17]} className="w-full accent-teal-700" value={Math.min(x.approved,x.goal)} max={x.goal}/></Link>)}</div></section>}</>}
 {issuer&&<section id="seats" className={card+" scroll-mt-28"}><h2 className="text-xl font-bold">{t[18]}</h2>
 <form className="my-4 grid gap-3 sm:grid-cols-2 sm:items-end"><input type="hidden" name="country" value={country}/><input type="hidden" name="month" value={month}/>
 <label>{t[19]}<select name="unit" defaultValue={unit} className={field}>{units?.data?.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></label><button className="rounded-xl border p-2">{t[5]}</button></form>
 {!seatError&&seats.length>0&&<dl className="my-4 grid gap-2 sm:grid-cols-3">{["issue","invite","mandate"].map((kind,i)=><div key={kind} className="rounded-xl bg-slate-50 p-3"><dt>{l[25+i]}</dt><dd className="text-2xl font-bold">{seats.filter(x=>x.kind===kind).length}</dd></div>)}</dl>}
 {seatError?<p role="alert">{t[22]}</p>:seats.length?<Seats replacement={identityPreview()} key={unit} locale={locale} rows={seats}/>:<p>{t[27]}</p>}</section>}
 {issuer&&<section className={card}><h2 className="text-xl font-bold">{l[28]}</h2>
 {journal?.error?<p role="alert">{l[33]}</p>:!journal?.data?.length?<p>{l[29]}</p>:<ol className="mt-3 divide-y">{journal.data.map((entry,i)=><li key={i} className="flex flex-wrap justify-between gap-2 py-3">
 <strong>{decisions[entry.action]?.[["fr","en","es"].indexOf(locale)]??"—"}</strong>
 <time dateTime={entry.happened_at}>{new Date(entry.happened_at).toLocaleString(locale,{timeZone:"UTC"})} UTC</time></li>)}</ol>}</section>}
 <PrivateFiles locale={locale} folder="pilotage"/>
 </div></main>
}

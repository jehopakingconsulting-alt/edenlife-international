import CountryPicker from "@/components/CountryPicker";
import {identityPreview} from "@/lib/portal/dc08m";
import {Notices,Replacement} from "./Identity";
import PrivateFiles from "@/components/PrivateFiles";
import {pages} from "@/lib/portal/dc08h";
import Link from "next/link";
import {redirect} from "next/navigation";
import {localeOf,portalPath} from "@/lib/portal/access";
import {getPortalContext} from "@/lib/portal/server";
import NominationForm from "./NominationForm";
import MfaPanel from "@/components/MfaPanel";
import {uuid,validMonth} from "@/lib/portal/dc08d-model";
import {governanceAction} from "./actions";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false}};
type Appointment={id:string;scope:string;code:string;title_fr:string;country_id:string|null;unit_id:string|null;starts_at:string;ends_at:string;accepted_at:string|null;revoked_at:string|null;is_active:boolean};
type Country={id:string;name:string;can_nominate_commission:boolean};
type Unit={id:string;country_id:string;name:string};
type Position={scope:string;code:string;title:string};
type GovernanceContext={dg:boolean;countries:Country[];units:Unit[];positions:Position[]};
type RegisterRow={id:string;scope:string;code:string;user_id:string;country_id:string|null;unit_id:string|null;starts_at:string;ends_at:string;accepted_at:string|null;revoked_at:string|null;expires_at:string;is_active:boolean};
type Metric={unit_id:string;unit_name:string;submitted:number;reviewed:number;approved:number;rejected:number;suspended:number;goal:number};
type ReportMetric={unit_id:string;unit_name:string;expected:number;received:number;missing:number;late:number};
type Report={id:string;title:string;body:string;status:string;position_code:string};
type Application={id:string;first_name:string;last_name:string;church_name:string;status:string;version:number};
const copy={
 fr:{title:"Gouvernance institutionnelle",back:"Retour à mon espace",denied:"Accès indisponible",ok:"Action enregistrée",failed:"Action refusée",activation:"Activer un mandat",code:"Code nominatif",activate:"Activer",mandates:"Mes mandats",active:"Actif",inactive:"Inactif",pastors:"Collabo Pasteurs — supervision",reports:"Rapports internes",department:"Département",month:"Période",country:"Pays",filter:"Filtrer",queue:"Commission — dossiers",empty:"Aucun élément accessible.",metrics:["Soumis","Contrôlés","Acceptés","Rejetés","Suspendus","Objectif"],rmetrics:["Attendus","Reçus","Manquants","En retard"],review:"Contrôler",approve:"Accepter",reject:"Rejeter",suspend:"Suspendre",reason:"Motif (rejet/suspension)"},
 en:{title:"Institutional governance",back:"Back to my space",denied:"Access unavailable",ok:"Action saved",failed:"Action denied",activation:"Activate appointment",code:"Personal code",activate:"Activate",mandates:"My appointments",active:"Active",inactive:"Inactive",pastors:"Collabo Pastors — supervision",reports:"Internal reports",department:"Department",month:"Period",country:"Country",filter:"Filter",queue:"Commission applications",empty:"No accessible items.",metrics:["Submitted","Reviewed","Accepted","Rejected","Suspended","Goal"],rmetrics:["Expected","Received","Missing","Late"],review:"Review",approve:"Approve",reject:"Reject",suspend:"Suspend",reason:"Reason (rejection/suspension)"},
 es:{title:"Gobernanza institucional",back:"Volver a mi espacio",denied:"Acceso no disponible",ok:"Acción registrada",failed:"Acción denegada",activation:"Activar un mandato",code:"Código personal",activate:"Activar",mandates:"Mis mandatos",active:"Activo",inactive:"Inactivo",pastors:"Pastores Colaboradores — supervisión",reports:"Informes internos",department:"Departamento",month:"Período",country:"País",filter:"Filtrar",queue:"Expedientes de comisión",empty:"No hay elementos accesibles.",metrics:["Enviados","Revisados","Aceptados","Rechazados","Suspendidos","Meta"],rmetrics:["Esperados","Recibidos","Pendientes","Retrasados"],review:"Revisar",approve:"Aceptar",reject:"Rechazar",suspend:"Suspender",reason:"Motivo (rechazo/suspensión)"}
};
const panel="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6";
const btn="rounded-xl bg-[#07366d] px-4 py-2 font-semibold text-white";
export default async function GovernancePage({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<Record<string,string|undefined>>}){
 const locale=localeOf((await params).locale),t=copy[locale],query=await searchParams,ctx=await getPortalContext();
 if(ctx.state==="visitor")redirect("/"+locale+"/login");
 if(ctx.state==="mfa")return <MfaPanel locale={locale}/>;
 if(ctx.state!=="allowed")return <p role="alert">{t.denied}</p>;
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.sub!==ctx.userId)return <p role="alert">{t.denied}</p>;
 if(claims.data.claims.aal!=="aal2")return <MfaPanel locale={locale}/>;
 const enabled=identityPreview(),history=query.history==="1",notices=pages(query.notices);
 const feed=enabled?await ctx.supabase.rpc("dc08m_feed",{p_register:history,p_page:notices}):null;
 const pg=pages(query.register);
 const [a,g,reg]=await Promise.all([ctx.supabase.rpc("dc08e_my_appointments"),ctx.supabase.rpc("dc08e_context"),ctx.supabase.rpc("dc08e_appointment_register",{p_limit:50,p_offset:(pg-1)*50})]);
 const appointments=(a.data??[]) as Appointment[],scope=(g.data??{dg:false,countries:[],units:[],positions:[]}) as GovernanceContext;
 const register=(reg.data??[]) as RegisterRow[],countries=scope.countries;
 const country=uuid(query.country)&&countries.some(c=>c.id===query.country)?query.country:countries.find(c=>c.name==="Haïti")?.id??countries[0]?.id;
 const units=scope.units.filter(d=>d.country_id===country);
 const unit=uuid(query.unit)&&units.some(d=>d.id===query.unit)?query.unit:units[0]?.id;
 const month=validMonth(query.month)?query.month:new Date().toISOString().slice(0,7);
 const page=typeof query.page==="string"&&/^\d{1,4}$/.test(query.page)?Math.max(1,Number(query.page)):1;
 const offset=(page-1)*50;
 const pageLink=(p:number)=>"/"+locale+"/dashboard/governance?"+new URLSearchParams({country:country??"",unit:unit??"",month,page:String(p)}).toString();
 const [m,r,i,q]=await Promise.all([
  country?ctx.supabase.rpc("dc08e_pastor_metrics",{p_country:country}):null,
  country?ctx.supabase.rpc("dc08e_report_overview",{p_country:country,p_period:month+"-01"}):null,
  country?ctx.supabase.rpc("dc08e_internal_reports",{p_country:country,p_period:month+"-01",p_limit:50,p_offset:offset}):null,
  unit?ctx.supabase.rpc("dc08e_commission_queue",{p_unit:unit,p_limit:50,p_offset:offset}):null
 ]);
 const metrics=(m?.data??[]) as Metric[],reportMetrics=(r?.data??[]) as ReportMetric[],reports=(i?.data??[]) as Report[],queue=(q?.data??[]) as Application[];
 const active=(x:Appointment)=>x.is_active;
 const canDecide=appointments.some(x=>active(x)&&x.scope==="commission"&&x.unit_id===unit);
 const bound=governanceAction.bind(null,locale);
 return <main className="bg-slate-50 px-3 py-8 sm:px-6"><div className="mx-auto max-w-6xl space-y-5 [overflow-wrap:anywhere]">
 <header className="rounded-3xl bg-[#07366d] p-6 text-white"><p className="text-amber-200">EDENLIFE International</p><h1 className="text-3xl font-bold">{t.title}</h1><Link className="mt-3 inline-block underline" href={portalPath(locale,ctx.role)}>{t.back}</Link><Link className="ml-4 inline-block underline" href={"/"+locale+"/dashboard/institutional-reports"}>{locale==="fr"?"Rapports institutionnels":locale==="en"?"Institutional reports":"Informes institucionales"}</Link><Link className="ml-4 inline-block underline" href={"/"+locale+"/dashboard/territorial-reports"}>{locale==="fr"?"Rapports territoriaux":locale==="en"?"Territorial reports":"Informes territoriales"}</Link></header>
 {enabled&&scope.dg&&<Link className="block rounded-xl border bg-white p-4 font-bold text-blue-900" href={"/"+locale+"/dashboard/territories"+(country?"?country="+country:"")}>{({fr:"Organisation territoriale",en:"Territorial organization",es:"Organización territorial"})[locale]} →</Link>}
 {(countries.length>0||["coordinator","administrator","executive_management"].includes(ctx.role))&&<Link className="block rounded-xl bg-blue-900 p-4 font-bold text-white" href={"/"+locale+"/dashboard/pilotage"+(country?"?country="+country:"")}>{locale==="fr"?"Pilotage institutionnel":locale==="es"?"Gestión institucional":"Institutional oversight"} →</Link>}
 {enabled&&<Link className="block rounded-xl border bg-white p-4 font-bold text-blue-900" href={"/"+locale+"/dashboard/personnel"}>{locale==="fr"?"Annuaire du personnel":locale==="en"?"Staff directory":"Directorio del personal"} →</Link>}
 {enabled&&<Link className="block rounded-xl border bg-white p-4 font-bold text-blue-900" href={"/"+locale+"/dashboard/office"}>{locale==="fr"?"Secrétariat général":locale==="en"?"General Secretariat":"Secretaría general"} →</Link>}
 {enabled&&<nav className="flex flex-wrap gap-4 rounded-xl border bg-white p-4 font-semibold text-blue-900 underline">
 {scope.dg&&<Link href={"/"+locale+"/dashboard/global"+(country?"?country="+country:"")}>{({fr:"Déploiement mondial",en:"Global network",es:"Red mundial"})[locale]}</Link>}
 {scope.dg&&<Link href={"/"+locale+"/dashboard/command"}>{locale==="fr"?"Centre de commandement":locale==="en"?"Command center":"Centro de mando"}</Link>}
 <Link href={"/"+locale+"/dashboard/decisions"}>{locale==="fr"?"Suivi des décisions":locale==="en"?"Decision tracking":"Seguimiento de decisiones"}</Link></nav>}
 {feed&&<Notices key={String(history)+notices} user={ctx.userId} locale={locale} rows={feed.data??[]} register={history} page={notices} failed={!!feed.error}/>}
 {query.result&&<p role="status" className={panel}>{query.result==="ok"?t.ok:t.failed}</p>}
 <section id="appointment" className={panel+" scroll-mt-28"}><h2 className="mb-3 text-xl font-bold">{t.activation}</h2><form action={bound} className="flex flex-wrap gap-3"><input type="hidden" name="operation" value="accept"/><label className="flex-1 min-w-0">{t.code}<input type="password" autoComplete="off" name="code" required pattern="[a-f0-9]{64}" maxLength={64} className="block w-full rounded-xl border p-2"/></label><button className={btn}>{t.activate}</button></form></section>
 <section className={panel}><h2 className="mb-3 text-xl font-bold">{t.mandates}</h2>{a.error?<p role="alert">{t.denied}</p>:appointments.length===0?<p>{t.empty}</p>:appointments.map(x=><p className="py-2" key={x.id}>{x.title_fr} · {x.code} · {active(x)?t.active:t.inactive}</p>)}</section>
 {scope.positions.length>0&&<NominationForm locale={locale} positions={scope.positions} countries={scope.countries.filter(c=>scope.dg||c.can_nominate_commission)} units={scope.units}/>}
 {reg.error&&<p role="alert">{t.denied}</p>}
 {(pg>1||register.length===50)&&<nav className="flex gap-4">{pg>1&&<Link href={pageLink(page)+"&register="+(pg-1)}>← {pg-1}</Link>}<b>{pg}</b>{register.length===50&&<Link href={pageLink(page)+"&register="+(pg+1)}>{pg+1} →</Link>}</nav>}
 {register.length>0&&<section className={panel}><h2 className="mb-3 text-xl font-bold">{locale==="fr"?"Registre des nominations":locale==="en"?"Appointment register":"Registro de nombramientos"}</h2>{register.map(x=><article key={x.id} className="border-t py-3"><p className="font-semibold">{x.scope} · {x.code} · {x.is_active?t.active:(x.accepted_at||x.revoked_at||Date.parse(x.expires_at)<=new Date().getTime())?t.inactive:t.activation}</p><p className="break-all text-sm">{x.user_id}</p><p className="text-sm">{x.starts_at.slice(0,10)} → {x.ends_at.slice(0,10)}</p>{!x.revoked_at&&<form className="mt-2 flex flex-wrap gap-2" action={bound}><input type="hidden" name="operation" value="revoke"/><input type="hidden" name="id" value={x.id}/><input name="reason" required maxLength={500} placeholder={t.reason} className="min-w-0 max-w-full rounded-lg border p-2"/><button className={btn}>{locale==="fr"?"Révoquer":locale==="en"?"Revoke":"Revocar"}</button></form>}{enabled&&x.is_active&&x.user_id!==ctx.userId&&<Replacement office id={x.id} locale={locale}/>}</article>)}</section>}
 {countries.length>0&&<form id="pastors" className={panel+" scroll-mt-24 grid gap-3 sm:grid-cols-3"}><label>{t.country}<CountryPicker locale={locale} areas={countries} initial={country} key={country} required/></label><label>{t.department}<select className="block w-full rounded-xl border p-2" name="unit" defaultValue={unit}>{units.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></label><label>{t.month}<input className="block w-full rounded-xl border p-2" type="month" name="month" defaultValue={month}/></label><button className={btn}>{t.filter}</button></form>}
 {(m?.error||r?.error||i?.error||q?.error)&&<p role="alert">{t.denied}</p>}
 {metrics.length>0&&<section className={panel}><h2 className="mb-4 text-xl font-bold">{t.pastors}</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{metrics.map(x=><article className="rounded-xl border p-3" key={x.unit_id}><h3 className="font-bold">{x.unit_name}</h3><p className="mt-2 text-2xl font-bold">{x.approved} / {x.goal}</p><progress className="w-full" max={x.goal} value={Math.min(x.goal,x.approved)} aria-label={t.metrics[2]}/><dl className="mt-2 grid grid-cols-2 text-sm">{[x.submitted,x.reviewed,x.approved,x.rejected,x.suspended,x.goal].map((v,i)=><div key={i}><dt>{t.metrics[i]}</dt><dd className="font-semibold">{v}</dd></div>)}</dl></article>)}</div></section>}
 {(reportMetrics.length>0||reports.length>0)&&<section id="reports" className={panel+" scroll-mt-24"}><h2 className="mb-4 text-xl font-bold">{t.reports}</h2><div className="grid gap-3 sm:grid-cols-2">{reportMetrics.map(x=><article key={x.unit_id} className="rounded-xl border p-3"><h3 className="font-bold">{x.unit_name}</h3><dl className="grid grid-cols-2 text-sm">{[x.expected,x.received,x.missing,x.late].map((v,i)=><div key={i}><dt>{t.rmetrics[i]}</dt><dd className="font-semibold">{v}</dd></div>)}</dl></article>)}</div>{reports.map(x=><details key={x.id} className="mt-3 rounded-xl border p-3"><summary className="font-semibold">{x.title} · {x.position_code} · {x.status}</summary><p className="mt-2 whitespace-pre-wrap break-words">{x.body}</p></details>)}</section>}
 {queue.length>0&&<section className={panel}><h2 className="mb-4 text-xl font-bold">{t.queue}</h2>{queue.map(x=><article className="border-t py-3" key={x.id}><h3 className="font-semibold">{x.first_name} {x.last_name}</h3><p>{x.church_name} · {x.status}</p>{canDecide&&["submitted","reviewed","approved"].includes(x.status)&&<form action={bound} className="mt-2 flex flex-wrap gap-2"><input type="hidden" name="country" value={country??""}/><input type="hidden" name="unit" value={unit??""}/><input type="hidden" name="month" value={month}/><input type="hidden" name="page" value={page}/><input type="hidden" name="id" value={x.id}/><input type="hidden" name="version" value={x.version}/>{x.status!=="submitted"&&<input className="rounded-xl border p-2" name="reason" maxLength={500} placeholder={t.reason}/>} {(x.status==="submitted"?[["review",t.review]]:x.status==="reviewed"?[["approve",t.approve],["reject",t.reject]]:[["suspend",t.suspend]]).map(([op,label])=><button key={op} name="operation" value={op} className={btn}>{label}</button>)}</form>}</article>)}</section>}
 {(page>1||reports.length===50||queue.length===50)&&<nav className="flex gap-4" aria-label="Pagination">{page>1&&<Link className="underline" href={pageLink(page-1)}>{locale==="fr"?"Précédent":locale==="en"?"Previous":"Anterior"}</Link>}<span>{page}</span>{(reports.length===50||queue.length===50)&&<Link className="underline" href={pageLink(page+1)}>{locale==="fr"?"Suivant":locale==="en"?"Next":"Siguiente"}</Link>}</nav>}
 <PrivateFiles locale={locale} folder="governance"/>
 </div></main>;
}

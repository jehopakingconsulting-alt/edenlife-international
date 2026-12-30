import CountryPicker from "@/components/CountryPicker";
import Link from "next/link";
import {redirect,notFound} from "next/navigation";
import {getPortalContext} from "@/lib/portal/server";
import {identityPreview} from "@/lib/portal/dc08m";
import {localeOf} from "@/lib/portal/access";
import {uuid} from "@/lib/portal/dc08d-model";
import {countries} from "@/lib/portal/countries";
import MfaPanel from "@/components/MfaPanel";
import {anchors,land} from "./atlas";
import Tree from "./Tree";
import type {Unit} from "../territories/model";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false},referrer:"no-referrer" as const};
type Area={id:string;iso_code:string;name:string;units:number;total:number;filled:number;pending:number};
export type Seat={code:string;state:"active"|"vacant"|"pending"|"planned";deadline:string|null;unit_id?:string};
type Office=Seat&{scope:string;title_fr:string;starts_at:string|null};
const panel="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6";
export default async function Network({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{country?:string}>}){
 if(!identityPreview())notFound();
 const locale=localeOf((await params).locale),ctx=await getPortalContext(),q=await searchParams;
 const idx=["fr","en","es"].indexOf(locale),t=(fr:string,en:string,es:string)=>[fr,en,es][idx];
 const denied=<p role="alert" className={panel}>{t("Accès indisponible","Access unavailable","Acceso no disponible")}</p>;
 if(ctx.state==="visitor")redirect("/"+locale+"/login");
 if(ctx.state==="mfa")return <MfaPanel locale={locale}/>;
 if(ctx.state!=="allowed"||ctx.role!=="executive_management")return denied;
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.sub!==ctx.userId)return denied;
 if(claims.data.claims.aal!=="aal2")return <MfaPanel locale={locale}/>;
 const db=ctx.supabase,scope=await db.rpc("dc08e_context"),root="/"+locale+"/dashboard/";
 if(scope.error||scope.data?.dg!==true)return denied;
 const country=q.country??scope.data.countries.find((c:{name:string})=>c.name==="Haïti")?.id;
 if(!uuid(country))return denied;
 const res=await db.rpc("dc08z_network",{p_country:country});
 if(res.error||!res.data)return denied;
 const {countries:areas,offices,units,seats,asof}=res.data as {countries:Area[];offices:Office[];units:Unit[];seats:Seat[];asof:string};
 const current=areas.find(a=>a.id===country);
 if(!current)return denied;
 const name=(c:Area)=>countries.find(a=>a[0]===c.iso_code)?.[idx+2]??c.name;
 const active=areas.filter(a=>a.units>0);
 const totals=areas.reduce((s,a)=>[s[0]+a.units,s[1]+a.filled,s[2]+a.pending,s[3]+a.total-a.pending-a.filled],[0,0,0,0]);
 const labels=[t("Pays et territoires structurés","Countries with units","Países con unidades"),t("Coordinations","Units","Coordinaciones"),t("Postes occupés","Filled seats","Puestos ocupados"),t("Invitations en attente","Pending invitations","Invitaciones pendientes"),t("Postes vacants","Vacancies","Vacantes")];
 const status={active:t("Occupé","Filled","Ocupado"),pending:t("Invitation","Invitation","Invitación"),vacant:t("Vacant","Vacant","Vacante"),planned:t("Programmé","Scheduled","Programado")};
 const link=(a:Area)=>root+"global?country="+a.id;
 const gov=root+"governance?country="+country;
 const date=(s:string)=>new Date(s).toLocaleDateString(locale,{timeZone:"UTC",day:"numeric",month:"short",year:"numeric"});
 const due=[...offices,...seats].filter(s=>s.deadline&&Date.parse(s.deadline)-Date.parse(asof)<=30*86400000).sort((a,b)=>Date.parse(a.deadline!)-Date.parse(b.deadline!));
 return <main className="min-h-screen bg-slate-50 px-3 py-8 text-slate-900 sm:px-6"><div className="mx-auto max-w-7xl space-y-5 [overflow-wrap:anywhere]">
 <header className="rounded-3xl bg-[#062c54] p-6 text-white">
 <Link className="text-sm font-bold text-amber-200 underline" href={root+"command?country="+country}>← {t("Centre de commandement","Command center","Centro de mando")}</Link>
 <h1 className="mt-4 text-3xl font-bold">{t("Déploiement mondial","Global network","Red mundial")}</h1>
 <p className="mt-2 text-sm text-blue-100">{t("Réseau territorial","Territorial network","Red territorial")} · {date(asof)} UTC</p>
 <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5">{[active.length+" / "+areas.length,...totals].map((v,i)=><div key={i} className="rounded-xl bg-white/10 p-3"><dt className="text-sm">{labels[i]}</dt><dd className="text-2xl font-bold">{v}</dd></div>)}</dl></header>
 <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]"><section className={panel}>
 <h2 className="text-xl font-bold">{t("Carte des implantations","Network map","Mapa de presencia")}</h2>
 <svg viewBox="0 0 1080 540" className="my-3 w-full rounded-xl bg-[#062c54]" aria-label={labels[0]}>
 <path d={land} fill="#658fa8" fillRule="evenodd"/>
 {active.map(a=>{const point=anchors[a.iso_code];if(!point)return null;const [x,y]=point;
 return <a href={link(a)} key={a.id} aria-label={name(a)}><title>{name(a)+" · "+a.units}</title>
 <circle cx={(180+x)*3} cy={(90-y)*3} r="12" stroke="white" strokeWidth="3" fill={a.id===country?"#ffca28":"#14e4be"}/></a>})}</svg>
 <p className="text-sm text-slate-600">{t("Un repère par pays structuré. Les points ne localisent pas les personnes.","One marker per country with units. No individual locations.","Un punto por país con unidades. No se ubica a personas.")}</p></section>
 <section className={panel}><form><label className="font-bold">{t("Explorer un pays","Explore a country","Explorar un país")}<CountryPicker key={country} locale={locale} initial={country} areas={areas} required/></label>
 <button className="my-3 min-h-11 rounded-xl bg-blue-900 px-5 font-semibold text-white">{t("Afficher","View","Ver")}</button></form>
 <h2 className="mb-2 font-bold">{t("Couverture des postes","Staffing coverage","Cobertura de puestos")}</h2>
 <ul className="max-h-64 overflow-auto">{active.map(a=><li key={a.id}><Link href={link(a)} className="block border-t py-3 text-sm font-bold text-blue-900">{name(a)} · {a.filled}/{a.total} {a.total?"("+Math.round(100*a.filled/a.total)+" %)":"—"}<progress className="mt-1 block w-full" value={a.filled} max={a.total||1} aria-label={name(a)}/></Link></li>)}</ul></section></div>
 <section className={panel}><h2 className="text-2xl font-bold text-blue-950">{name(current)} · {current.units} {labels[1]}</h2>
 <nav className="my-4 flex flex-wrap gap-4 font-bold text-blue-800 underline">{[["territories",t("Territoires","Territories","Territorios")],["governance",t("Nominations et révocations","Appointments and revocations","Nombramientos y revocaciones")],["checkpoint","CHECKPOINT"]].map(([r,title])=><Link key={r} href={root+r+"?country="+country}>{title}</Link>)}</nav>
 <h3 className="font-bold">{t("Échéances à 30 jours","Due in 30 days","Vencimientos en 30 días")} · {due.length}</h3>
 <p className="text-sm text-slate-600">{t("CA international et pays sélectionné. Les mandats territoriaux restent actifs jusqu’à révocation.","International board and selected country. Territorial mandates remain active until revoked.","Consejo internacional y país seleccionado. Los mandatos territoriales siguen activos hasta su revocación.")}</p>
 {due.map((s,i)=><Link key={i} className="mt-2 block text-blue-900 underline" href={s.unit_id?root+"pilotage?country="+country+"&unit="+s.unit_id:gov}>{date(s.deadline!)} · {s.code} · {units.find(u=>u.id===s.unit_id)?.name} {status[s.state]}</Link>)}</section>
 <div className="grid items-start gap-3 lg:grid-cols-3">{["international","national","independent"].map((key,i)=>{
 const group=offices.filter(o=>o.scope===key);
 return <details key={key} className={panel}><summary className="cursor-pointer font-bold">{[t("CA international","International board","Consejo internacional"),t("Comité national","National committee","Comité nacional"),t("Fonctions indépendantes","Independent offices","Funciones independientes")][i]} · {group.filter(o=>o.state==="active").length}/{group.length}</summary>
 {group.map(o=><div key={o.code} className="mt-3 border-t pt-2 text-sm"><b>{o.code} · {status[o.state]}</b><p lang="fr">{o.title_fr}</p>{o.starts_at&&o.state!=="pending"&&date(o.starts_at)} {o.deadline&&" → "+date(o.deadline)}</div>)}
 <Link className="mt-4 block font-bold text-blue-900 underline" href={gov}>{t("Gérer","Manage","Gestionar")} →</Link></details>})}</div>
 <Tree key={country} locale={locale} country={country} seats={seats} units={units}/>
 </div></main>
}

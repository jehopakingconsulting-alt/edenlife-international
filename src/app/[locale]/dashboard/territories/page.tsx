import Link from "next/link";
import {redirect} from "next/navigation";
import {getPortalContext} from "@/lib/portal/server";
import {identityPreview} from "@/lib/portal/dc08m";
import {localeOf} from "@/lib/portal/access";
import {uuid} from "@/lib/portal/dc08d-model";
import MfaPanel from "@/components/MfaPanel";
import CountryPicker from "@/components/CountryPicker";
import Directory from "./Directory";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false}};
type Country={id:string;name:string;iso_code:string;total:number};
export default async function Territories({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<Record<string,string|undefined>>}){
 const locale=localeOf((await params).locale),q=await searchParams;
 const t={
 fr:["Organisation territoriale","Gouvernance","Ouvrir le pays","Accès indisponible","Pays autorisés","Pays structurés","Territoires"],
 en:["Territorial organization","Governance","Open country","Access unavailable","Authorized countries","Countries with units","Units"],
 es:["Organización territorial","Gobernanza","Abrir país","Acceso no disponible","Países autorizados","Países con unidades","Unidades"]}[locale];
 const denied=<p role="alert" className="p-8">{t[3]}</p>;
 if(!identityPreview())return denied;
 const ctx=await getPortalContext();
 if(ctx.state==="visitor")redirect("/"+locale+"/login");
 if(ctx.state==="mfa")return <MfaPanel locale={locale}/>;
 if(ctx.state!=="allowed")return denied;
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.sub!==ctx.userId)return denied;
 if(claims.data.claims.aal!=="aal2")return <MfaPanel locale={locale}/>;
 const list=await ctx.supabase.rpc("dc08y_countries");
 const areas=(list.data??[]) as Country[];
 const current=q.country?areas.find(a=>a.id===q.country):areas.find(a=>a.iso_code==="HT")??areas[0];
 if(list.error||!current||!uuid(current.id))return denied;
 const res=await ctx.supabase.rpc("dc08y_tree",{p_country:current.id});
 if(res.error||!res.data)return denied;
 return <main className="bg-slate-50 px-4 py-8 text-slate-900"><div className="mx-auto max-w-6xl space-y-5">
 <header className="rounded-3xl bg-[#07366d] p-6 text-white"><Link className="font-semibold text-amber-200 underline" href={"/"+locale+"/dashboard/governance?country="+current.id}>← {t[1]}</Link>
 <h1 className="mt-3 text-3xl font-bold">{t[0]}</h1>
 <dl className="mt-6 flex flex-wrap gap-x-12 gap-y-3">{[areas.length,areas.filter(a=>a.total>0).length,areas.reduce((s,a)=>s+a.total,0)].map((n,i)=><div key={i}><dt className="text-sm text-blue-100">{t[4+i]}</dt><dd className="text-2xl font-bold">{n}</dd></div>)}</dl></header>
 <form className="flex flex-wrap items-end gap-3"><div className="min-w-0 flex-auto"><CountryPicker key={current.id} locale={locale} areas={areas} initial={current.id} required/></div><button className="min-h-11 rounded-lg bg-blue-900 px-5 font-bold text-white">{t[2]}</button></form>
 <Directory key={current.id+":"+res.data.units.length+":"+q.result} locale={locale} country={current} units={res.data.units} manage={res.data.manage} result={q.result} focusId={q.unit}/>
 </div></main>
}

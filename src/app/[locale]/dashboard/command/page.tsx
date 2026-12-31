import CountryPicker from "@/components/CountryPicker";
import Link from "next/link";
import {redirect,notFound} from "next/navigation";
import {getPortalContext} from "@/lib/portal/server";
import {identityPreview} from "@/lib/portal/dc08m";
import {localeOf,portalPath} from "@/lib/portal/access";
import {uuid,validMonth} from "@/lib/portal/dc08d-model";
import {overview,words,events,type Summary} from "@/lib/portal/dc08p";
import ExecutiveMap from "@/components/ExecutiveMap";
import PortalLogout from "@/components/PortalLogout";
import MfaPanel from "@/components/MfaPanel";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false},referrer:"no-referrer" as const};
const panel="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6";
const field="mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-slate-400 bg-white px-3";
export default async function Command({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<Record<string,string|undefined>>}){
 if(!identityPreview())notFound();
 const locale=localeOf((await params).locale),t=words[locale],ctx=await getPortalContext(),q=await searchParams;
 const denied=<p role="alert" className={panel}>{t[30]}</p>;
 if(ctx.state==="visitor")redirect("/"+locale+"/login");
 if(ctx.state==="mfa")return <MfaPanel locale={locale}/>;
 if(ctx.state!=="allowed"||ctx.role!=="executive_management")return denied;
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.sub!==ctx.userId)return denied;
 if(claims.data.claims.aal!=="aal2")return <MfaPanel locale={locale}/>;
 const db=ctx.supabase,scope=await db.rpc("dc08e_context"),root="/"+locale+"/dashboard/";
 if(scope.error||scope.data?.dg!==true||!Array.isArray(scope.data.countries))return denied;
 const countries=scope.data.countries as {id:string;name:string}[];
 const country=q.country??countries.find(c=>c.name==="Haïti")?.id??countries[0]?.id,month=q.month??new Date().toISOString().slice(0,7);
 if(!uuid(country)||!countries.some(c=>c.id===country)||!validMonth(month))return denied;
 const result=await db.rpc("dc08p_command",{p_country:country,p_period:month+"-01"});
 if(result.error||!result.data)return denied;
 const x=result.data as Summary;
 let model;
 try{model=overview(x,country,month)}catch{return denied}
 const {list,totals,scope:filter,notices}=model,r=x.reports,o=x.offices;
 const num=(n:number)=>n.toLocaleString(locale);
 const checkpoint="checkpoint"+filter;
 const cards:[number,number|null,number|null,string,string][]=[
 [6,r.received,r.expected,r.overdue+" "+t[11]+" · "+r.late+" "+t[12],checkpoint],
 [7,r.ambReceived,r.ambExpected,x.ambassadors+" "+t[13],checkpoint+"&position=AMB"],
 [8,o.received,o.expected,t[14]+" · "+o.overdue+" "+t[11],"institutional-reports?month="+month],
 [9,totals.approved,totals.goal,t[53]+" · "+t[42].split("·").at(-1),"governance"+filter+"#pastors"]];
 const paths={office:"office",decision:"decisions",term:"personnel",announcement:checkpoint,reports:checkpoint,institutional:cards[2][4]};
 const current=new Set([16,17,18,19,21,22,23,24,25,26]);
 return <main className="min-h-screen bg-[#f1f6fb] px-3 py-6 text-[#092d52] [overflow-wrap:anywhere] sm:px-6">
 <div className="mx-auto max-w-6xl space-y-5">
 <header className="rounded-3xl bg-gradient-to-br from-[#041f40] to-[#085894] p-5 text-white sm:p-8">
 <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-bold tracking-widest text-amber-200">EDENLIFE INTERNATIONAL · {t[1]}</p>
 <h1 className="my-3 text-3xl font-bold sm:text-4xl">{t[0]}</h1><p>{x.today} UTC</p></div>
 <div className="rounded-xl bg-white p-1 text-slate-800"><PortalLogout locale={locale}/></div></div>
 <nav className="mt-5 flex flex-wrap gap-x-5 gap-y-3 text-sm font-semibold underline underline-offset-4">
 <Link href={root+"store"}>ELI STORE</Link><Link href={portalPath(locale,ctx.role)}>{t[2]}</Link><Link href={root+"governance"}>{t[52]}</Link>
 <Link href={root+"personnel"}>{t[48]}</Link><Link href={root+"decisions"}>{t[31]}</Link><Link href={root+"office"}>{t[17]}</Link>
 <Link href={root+"global?country="+country}>{({fr:"Déploiement mondial",en:"Global network",es:"Red mundial"})[locale]}</Link><a href="#calendar">{t[28]}</a></nav></header>
 <form className={panel+" grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"}>
 <label className="min-w-0">{t[3]}<CountryPicker locale={locale} areas={countries} initial={country} key={country} required/></label>
 <label className="min-w-0">{t[4]}<input name="month" type="month" min="2000-01" max="2100-12" required defaultValue={month} className={field}/></label>
 <button className="min-h-11 rounded-xl bg-[#07366d] px-6 font-bold text-white">{t[5]}</button></form>
 <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([key,value,target,detail,path])=>
 <Link key={key} prefetch={false} href={root+path} className="flex min-w-0 flex-col gap-2 rounded-2xl border border-blue-100 bg-white p-5 hover:border-blue-600">
 <span className="font-semibold">{t[key]} →</span>{target&&value!==null?<><strong className="text-2xl tabular-nums">{num(value)} / {num(target)}</strong><progress className="h-2 w-full accent-[#087770]" aria-label={t[key]} value={value} max={target}/></>:<strong>{t[target===null?46:10]}</strong>}
 <span className="mt-auto text-sm text-slate-600">{detail}</span></Link>)}</div>
 <p className="text-sm">{t[54]} {x.nextDue&&t[47]+" · "+x.nextDue.slice(0,10)+" UTC"}</p>
 <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
 <section className={panel}><h2 className="mb-3 text-xl font-bold">{t[15]}</h2>
 {!notices.length&&<p>{t[27]}</p>}
 {notices.map(([i,n,path])=><Link key={i} prefetch={false} href={root+path} className="flex items-center justify-between gap-3 border-b py-3 hover:underline">
 <div><p className="font-semibold">{t[i]} →</p><p className="text-xs text-slate-600">{current.has(i)?i===21?t[3]+" · "+t[42].split("·").at(-1):t[42]:t[43]}</p></div>
 <strong className={"rounded-xl px-3 py-2 "+([16,49,55].includes(i)?"bg-red-100 text-red-900":"bg-blue-50 text-blue-900")}>{num(n)}</strong></Link>)}
 <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold underline"><Link href={root+"decisions"}>{t[50]}</Link><Link href={root+"pilotage"+filter}>{t[22]}</Link><Link href={root+checkpoint}>CHECKPOINT</Link></div></section>
 <section id="calendar" className={panel+" scroll-mt-24"}><h2 className="mb-2 text-xl font-bold">{t[28]} · {month}</h2>
 <p className="mb-3 text-sm text-slate-600">{t[44]} UTC</p>
 {!x.agenda.length&&<p>{t[29]}</p>}<ol className="max-h-[32rem] overflow-auto">{x.agenda.slice(0,100).map((e,i)=>
 <li key={i}><Link prefetch={false} href={root+paths[e.kind]+(e.kind==="office"&&uuid(e.target)?"?doc="+e.target:"")} className="flex items-center gap-3 border-b py-3 hover:underline">
 <time dateTime={e.day} className="rounded-xl bg-sky-50 p-3 text-lg font-bold">{e.day.slice(-2)}</time><div><p className="text-xs font-bold uppercase text-blue-800">{events[locale][e.kind]}</p>{e.title}</div></Link></li>)}</ol>
 {x.agenda.length>100&&<p>{t[45]}</p>}</section></div>
 <ExecutiveMap key={country+month} locale={locale} list={list} country={country} month={month}/>
 </div></main>
}

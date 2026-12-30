import {nomination} from "@/lib/portal/dc09a";
import CountryPicker from "@/components/CountryPicker";
import Link from "next/link";
import {redirect,notFound} from "next/navigation";
import {getPortalContext} from "@/lib/portal/server";
import {identityPreview} from "@/lib/portal/dc08m";
import {localeOf} from "@/lib/portal/access";
import {uuid} from "@/lib/portal/dc08d-model";
import {pages} from "@/lib/portal/dc08h";
import {labels,kinds,states,type DocumentRow,type Operation} from "@/lib/portal/dc08o";
import MfaPanel from "@/components/MfaPanel";
import {write} from "./actions";
import Print from "./Print";
import Paper,{stamp} from "./Paper";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false},referrer:"no-referrer" as const};
const panel="rounded-2xl border bg-white p-5 print:hidden";
const field="block min-h-11 w-full min-w-0 rounded-lg border border-slate-400 bg-white p-2";
const button="min-h-11 rounded-xl bg-[#07366d] px-4 py-2 font-semibold text-white";
export default async function Office({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<Record<string,string|undefined>>}){
 if(!identityPreview())notFound();
 const locale=localeOf((await params).locale),t=labels[locale],ctx=await getPortalContext(),q=await searchParams;
 if(ctx.state==="visitor")redirect("/"+locale+"/login");
 if(ctx.state==="mfa")return <MfaPanel locale={locale}/>;
 if(ctx.state!=="allowed")return <p role="alert">{t.error}</p>;
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.sub!==ctx.userId)return <p role="alert">{t.error}</p>;
 if(claims.data.claims.aal!=="aal2")return <MfaPanel locale={locale}/>;
 const root="/"+locale+"/dashboard/office",doc=q.doc,badge=q.badge;
 if((doc!==undefined&&!uuid(doc))||(badge!==undefined&&!uuid(badge))||(doc&&badge))return <p role="alert">{t.error}</p>;
 const page=doc?1:pages(q.page),state=!doc&&q.state&&states.includes(q.state)?q.state:"all";
 const [response,entry]=await Promise.all([ctx.supabase.rpc("dc08o_read",{p_doc:doc??null,p_state:state,p_page:page}),
 badge?ctx.supabase.rpc("dc08n_directory",{p_badge:badge}):null]);
 const rows=(response.data?.items??[]) as DocumentRow[],counts=response.data?.counts??{};
 const d=doc?rows.find(x=>x.id===doc):undefined,person=entry?.data?.[0];
 const preset=person&&q.template==="NOM"?nomination(person,locale):null;
 const total=states.slice(1).reduce((a,k)=>a+Number(counts[k]??0),0);
 const formAction=write.bind(null,locale),version=d&&<><input type="hidden" name="doc" value={d.id}/><input type="hidden" name="version" value={d.version}/></>;
 const next=(p:number)=>root+"?state="+state+"&page="+p;
 return <main className="min-h-screen bg-slate-50 px-3 py-7 text-slate-900 [overflow-wrap:anywhere] print:bg-white print:p-0">
 <div className="mx-auto max-w-4xl space-y-5">
 <header className="rounded-3xl bg-[#07366d] p-6 text-white print:hidden"><p className="font-bold tracking-wide text-amber-200">EDENLIFE INTERNATIONAL</p><h1 className="my-3 text-3xl font-bold">{t.title}</h1>
 <nav className="flex flex-wrap gap-4 underline"><Link href={"/"+locale+"/dashboard/governance"}>← {t.back}</Link><Link href={root}>{t.states[0]}</Link><Link href={"/"+locale+"/dashboard/personnel"}>{t.choose} →</Link></nav></header>
 {(q.error||response.error||(doc&&!d)||(badge&&!person))?<p className={panel} role="alert">{t.error}</p>:q.saved&&<p className={panel} role="status">{t.saved}</p>}
 {!badge&&!doc&&!response.error&&<>
 <nav className="grid grid-cols-2 gap-2 sm:grid-cols-4">{states.map((s,i)=><Link key={s} href={root+"?state="+s} aria-current={state===s?"page":undefined} className={"rounded-2xl border p-3 "+(s===state?"bg-[#07366d] text-white":"bg-white")}>{t.states[i]}<strong className="block text-2xl">{i?counts[s]??0:total}</strong></Link>)}</nav>
 <div className={panel}>{!rows.length&&<p>{t.empty}</p>}{rows.slice(0,25).map(r=><Link prefetch={false} key={r.id} href={root+"?doc="+r.id} className="block border-b py-4 hover:bg-slate-50">
 <span className="text-sm font-semibold text-blue-900">{r.reference||t.names[kinds.indexOf(r.kind)]} · {t.states[states.indexOf(r.state)]}</span>
 <h2 className="font-bold">{r.subject}</h2><p>{r.holder} · {r.area}</p></Link>)}</div>
 <nav className="flex gap-4 underline">{page>1&&<Link href={next(page-1)}>← {page-1}</Link>}{rows.length>25&&page<9999&&<Link href={next(page+1)}>{page+1} →</Link>}</nav></>}
 {d&&<><Paper d={d}/><Print label={t.print}/>
 {d.reason&&<p className={panel}>{d.reason}</p>}</>}
 {(person||d?.rights.includes("edit"))&&<form action={formAction} className={panel+" grid grid-cols-1 gap-3"}>
 {person?<><input type="hidden" name="badge" value={person.badge}/><h2 className="text-xl font-bold">{t.new} · {person.full_name}</h2>
 <p>{person.title_fr} · {person.serial}</p><label>{t.type}<select name="kind" className={field}>{kinds.map((k,i)=><option key={k} disabled={!!preset&&k!=="NOM"} value={k}>{t.names[i]}</option>)}</select></label></>:version}
 <p>{t.hint}</p><label>{t.subject}<input name="subject" required minLength={3} maxLength={160} defaultValue={d?.subject??preset?.subject} className={field}/></label>
 <label>{t.body}<textarea name="body" required minLength={10} maxLength={6000} rows={8} defaultValue={d?.body??preset?.body} className={field}/></label>
 <p className="text-sm">{t.event}</p><label>{t.date}<input type="datetime-local" name="event" defaultValue={d?.event_at?new Date(d.event_at).toISOString().slice(0,16):""} className={field}/></label>
 <label>{{fr:"Pays du lieu indiqué",en:"Country of venue",es:"País del lugar indicado"}[locale]}<CountryPicker locale={locale} code initial={d?.place?.match(/ \[([A-Z]{2})\]$/)?.[1]}/></label>
 <label>{t.place}<input maxLength={150} name="place" defaultValue={d?.place?.replace(/ \[[A-Z]{2}\]$/,"")} className={field}/></label>
 <button className={button} name="op" value={person?"create":"edit"}>{person?t.ops.create:t.ops.edit}</button></form>}
 {d&&(["submit","approve","return","sign","withdraw"] as Operation[]).filter(op=>d.rights.includes(op)).map(op=>
 <form key={op} action={formAction} className={panel+" grid grid-cols-1 gap-3"}>{version}
 {(op==="return"||op==="withdraw")&&<label>{t.note}<textarea name="reason" required minLength={5} maxLength={500} className={field}/></label>}
 {op==="sign"&&<label><input type="checkbox" name="confirm" value="yes" required/> {t.confirm}</label>}
 <button name="op" value={op} className={op==="withdraw"?"min-h-11 rounded-xl bg-red-900 p-3 text-white":button}>{t.ops[op]}</button></form>)}
 {d?.history&&<details className={panel}><summary className="cursor-pointer font-semibold">{t.log}</summary>
 {d.history.map(a=><p className="border-b py-3" key={a.v}>V{a.v} · {stamp(a.at)} · {t.ops[a.op as Operation]} {a.note}</p>)}</details>}
 </div></main>
}

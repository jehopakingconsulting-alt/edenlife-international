import Link from "next/link";
import {redirect,notFound} from "next/navigation";
import {getPortalContext} from "@/lib/portal/server";
import {identityPreview} from "@/lib/portal/dc08m";
import {localeOf} from "@/lib/portal/access";
import {uuid} from "@/lib/portal/dc08d-model";
import {pages} from "@/lib/portal/dc08h";
import {actions,words,ops,states,type Task} from "@/lib/portal/dc08p";
import MfaPanel from "@/components/MfaPanel";
import {decide} from "./actions";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false},referrer:"no-referrer" as const};
const panel="rounded-2xl border bg-white p-5";
const field="block min-h-11 w-full min-w-0 rounded-lg border border-slate-400 p-2";
const button="min-h-11 rounded-xl bg-[#07366d] px-4 py-2 font-semibold text-white";
export default async function Decisions({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<Record<string,string|undefined>>}){
 if(!identityPreview())notFound();
 const locale=localeOf((await params).locale),t=words[locale],ctx=await getPortalContext(),q=await searchParams;
 if(ctx.state==="visitor")redirect("/"+locale+"/login");
 if(ctx.state==="mfa")return <MfaPanel locale={locale}/>;
 if(ctx.state!=="allowed")return <p role="alert">{t[30]}</p>;
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.sub!==ctx.userId)return <p role="alert">{t[30]}</p>;
 if(claims.data.claims.aal!=="aal2")return <MfaPanel locale={locale}/>;
 const root="/"+locale+"/dashboard/",pg=pages(q.page),archive=q.archive==="1";
 const [context,tasks]=await Promise.all([ctx.supabase.rpc("dc08e_context"),ctx.supabase.rpc("dc08p_tasks",{p_page:pg,p_archive:archive})]);
 const dg=!context.error&&context.data?.dg===true;
 const card=dg&&uuid(q.badge)?await ctx.supabase.rpc("dc08n_directory",{p_badge:q.badge}):null;
 const person=card?.data?.[0],list=(tasks.data??[]) as Task[],bound=decide.bind(null,locale);
 const href=(i:number)=>root+"decisions?page="+i+"&archive="+Number(archive);
 return <main className="min-h-screen bg-slate-50 px-3 py-7 text-slate-900 [overflow-wrap:anywhere]"><div className="mx-auto max-w-4xl space-y-4">
 <header className="rounded-3xl bg-[#07366d] p-6 text-white"><h1 className="mb-4 text-3xl font-bold">{t[31]}</h1>
 <nav className="flex flex-wrap gap-4 underline"><Link href={root+"governance"}>{t[52]}</Link>{dg&&<><Link href={root+"command"}>{t[0]}</Link><Link href={root+"personnel"}>{t[48]}</Link></>}
 <Link href={root+"decisions"}>{t[50]}</Link><Link href={root+"decisions?archive=1"}>{t[32]}</Link></nav></header>
 {tasks.error||q.error||(q.badge&&(!person||person.own))?<p className={panel} role="alert">{t[41]}</p>:q.saved&&<p role="status">{t[40]}</p>}
 {person&&!person.own&&<form action={bound} className={panel+" grid grid-cols-1 gap-3"}><h2 className="font-bold">{t[33]} · {person.full_name} · {person.position_code}</h2>
 <input type="hidden" name="id" value={person.badge}/><input type="hidden" name="v" value="0"/>
 <label>{t[34]}<textarea required name="note" minLength={5} maxLength={220} className={field}/></label>
 <label>{t[35]}<input type="date" name="due" required className={field}/></label>
 <button className={button} name="op" value="assign">{ops[locale].assign}</button></form>}
 {!tasks.error&&!list.length&&<p>{t[38]}</p>}
 {list.slice(0,25).map(r=><article className={panel+" space-y-3"} key={r.id}>
 <p className="font-semibold text-blue-900">{states[locale][r.state]} · {t[35]} · {r.due}</p><h2 className="text-xl font-bold">{r.title}</h2><p>{r.label}</p>
 {!r.live&&<p className="font-bold text-red-900">{t[37]}</p>}
 <details><summary className="cursor-pointer font-semibold">{t[39]}</summary>{r.history.map((h,i)=><p className="border-b py-2" key={i}>{h.at.slice(0,16).replace("T"," ")} UTC · {ops[locale][h.op]} · {h.note}</p>)}</details>
 {actions(r,dg).map(op=><details key={op}><summary className="cursor-pointer py-2 font-bold text-blue-900">{ops[locale][op]}</summary><form action={bound} className="grid grid-cols-1 gap-3"><input type="hidden" name="id" value={r.id}/><input type="hidden" name="v" value={r.v}/>
 {op!=="start"&&<label>{t[36]}<textarea name="note" required minLength={5} maxLength={1000} className={field}/></label>}
 <button name="op" value={op} className={button}>{ops[locale][op]}</button></form></details>)}</article>)}
 <nav className="flex gap-4 underline">{pg>1&&<Link href={href(pg-1)}>← {pg-1}</Link>}{list.length>25&&pg<9999&&<Link href={href(pg+1)}>{pg+1} →</Link>}</nav>
 </div></main>
}

import {notFound,redirect} from "next/navigation";
import {identityPreview} from "@/lib/portal/dc08m";
import {getPortalContext} from "@/lib/portal/server";
import {localeOf} from "@/lib/portal/access";
import {uuid} from "@/lib/portal/dc08d-model";
import MfaPanel from "@/components/MfaPanel";
import {registerAction} from "./actions";
import {words,kinds,states,ops} from "./text";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false},referrer:"no-referrer" as const};
type Row={id:string;category:string;title:string;due:string|null;revision:number;state:string;own:boolean;assigned:boolean};
type Version={rev:number;op:string;note:string;at:string;author:string;body:string;title:string;due:string;evidence:string};
type Detail=Row&{body:string;evidence:string;history:Version[]};
type Params={vaultError?:string;id?:string;add?:string;kind?:string;state?:string;filter?:string;error?:string};
const field="mt-1 block w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal";
const box="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 space-y-4";
export default async function Compliance({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<Params>}){
 if(!identityPreview())notFound();
 const l=localeOf((await params).locale),w=words[l],t=w.ui,q=await searchParams,ctx=await getPortalContext();
 if(ctx.state==="visitor")redirect("/"+l+"/login");
 if(ctx.state==="mfa")return <MfaPanel locale={l}/>;
 if(ctx.state!=="allowed"||q.id!==undefined&&!uuid(q.id))notFound();
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.sub!==ctx.userId)notFound();
 if(claims.data.claims.aal!=="aal2")return <MfaPanel locale={l}/>;
 const {data,error}=await ctx.supabase.rpc("dc09d_register",{op:"list",p:{}});
 if(error||!data)notFound();
 const rows:Row[]=data.records,team:{id:string;name:string}[]=data.reviewers;
 const r:Detail|undefined=q.id?(await ctx.supabase.rpc("dc09d_register",{op:"read",p:{id:q.id}})).data:undefined;
 if(q.id&&!r)notFound();
 const root="/"+l+"/dashboard",path=root+"/compliance",action=registerAction.bind(null,l);
 const v={
 fr:["Coffre privé","Déposer un PDF","4 PDF maximum, 2 Mio chacun. Dépôt permanent visible par l’auteur et le réviseur affecté. Enregistrez vos modifications avant le dépôt. Vérifiez les signatures séparément.","Dépôt impossible. Vérifiez la version, le format, les doublons et la capacité.","Télécharger"],
 en:["Private vault","Add PDF","Up to 4 PDFs, 2 MiB each. Permanent files visible to the author and assigned reviewer. Save edits before uploading. Verify signatures separately.","Upload failed. Check version, format, duplicates and capacity.","Download"],
 es:["Archivo privado","Añadir PDF","Hasta 4 PDF de 2 MiB cada uno. Archivos permanentes visibles para el autor y el revisor asignado. Guarde los cambios antes de subirlos. Verifique las firmas por separado.","Error de carga. Compruebe la versión, el formato, los duplicados y el espacio.","Descargar"]
 }[l];
 const originals=r&&(r.own||r.assigned)?(await ctx.supabase.rpc("dc09e_vault",{op:"list",p_id:r.id})).data:null;
 const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Toronto"}).format(new Date());
 const days=(x:Row)=>x.due?(Date.parse(x.due)-Date.parse(today))/86400000:Infinity;
 const groups=[(x:Row)=>days(x)<0,(x:Row)=>days(x)>=0&&days(x)<=30,(x:Row)=>x.assigned&&x.state==="review"];
 const filtered=rows.filter(x=>(!q.kind||x.category===q.kind)&&(!q.state||x.state===q.state)&&(!q.filter||groups[Number(q.filter)]?.(x)));
 const cat=r?.category??(q.add&&kinds.includes(q.add)?q.add:"");
 const ids=r&&<><input type="hidden" name="id" value={r.id}/><input type="hidden" name="revision" value={r.revision}/></>;
 const button=(i:number)=> <button className={"rounded-lg px-4 py-3 font-bold text-white "+(i===6?"bg-emerald-800":"bg-[#083664]")} name="op" value={ops[i]}>{w.ops[i]}</button>;
 const note=<label className="block">{t[10]}<textarea name="note" minLength={10} maxLength={800} required className={field}/></label>;
 const editor=!r||r.own&&["draft","returned"].includes(r.state);
 return <section className="min-h-screen bg-slate-50 px-4 py-8 text-[#082e5b] [overflow-wrap:anywhere]"><div className="mx-auto max-w-5xl space-y-5">
 <div className="rounded-2xl bg-[#082e5b] p-6 text-white sm:p-9">
 <nav className="flex gap-5 text-sm text-sky-100 underline"><a href={root}>← {t[1]}</a><a href={path}>{t[13]}</a></nav>
 <h1 className="my-4 text-3xl font-bold">{t[0]}</h1><p className="max-w-3xl text-sm leading-6">{t[21]}</p></div>
 {q.error&&<p role="alert" className="rounded-lg bg-amber-100 p-4">{t[20]}</p>}
 {!cat?<><div className="grid grid-cols-2 gap-3 md:grid-cols-4">
 {[rows.length,...groups.map(g=>rows.filter(g).length)].map((n,i)=><a key={i} href={i?path+"?filter="+(i-1):path} className="rounded-xl border bg-white p-4 hover:border-sky-600"><span className="block text-sm">{i?t[13+i]:t[26]}</span><b className={i===1&&n?"text-3xl text-red-800":"text-3xl"}>{n}</b></a>)}</div>
 <details className={box}><summary className="cursor-pointer font-bold">＋ {t[2]}</summary>
 <div className="grid gap-2 sm:grid-cols-2">{kinds.map((k,i)=><a className="rounded-lg bg-sky-50 p-3 font-semibold hover:underline" key={k} href={path+"?add="+k}>{w.kinds[i]} →</a>)}</div></details>
 <div className={box}><form action={path} className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
 <label>{t[3]}<select className={field} name="kind" defaultValue={q.kind}><option value="">{t[17]}</option>{kinds.map((k,i)=><option value={k} key={k}>{w.kinds[i]}</option>)}</select></label>
 <label>{t[25]}<select name="state" className={field} defaultValue={q.state}><option value="">{t[17]}</option>{states.map((k,i)=><option key={k} value={k}>{w.states[i]}</option>)}</select></label>
 <label>{t[13]}<select name="filter" defaultValue={q.filter} className={field}><option value="">{t[17]}</option>{groups.map((_,i)=><option key={i} value={i}>{t[14+i]}</option>)}</select></label>
 <button className="rounded-lg bg-sky-800 p-2 font-bold text-white">{t[18]}</button></form>
 {!filtered.length&&<p>{t[19]}</p>}
 {filtered.map(x=><a key={x.id} href={path+"?id="+x.id} className="block border-t pt-4 hover:underline">
 <span className="text-sm text-sky-800">{w.kinds[kinds.indexOf(x.category)]} · {w.states[states.indexOf(x.state)]} · V{x.revision}</span>
 <strong className="block text-lg">{x.title}</strong>{x.due&&<span className={days(x)<0?"text-red-800":""}>{days(x)<0?t[14]:t[7]} · {x.due}</span>}</a>)}</div></>:<>
 <div className={box}><h2 className="text-xl font-bold">{w.kinds[kinds.indexOf(cat)]} · {r?w.states[states.indexOf(r.state)]+" · V"+r.revision:t[2]}</h2>
 {cat==="conflict"&&<p className="font-semibold text-amber-800">{t[24]}</p>}
 {editor?<form action={action} className="space-y-4">{ids}<input type="hidden" name="category" value={cat}/>
 <p className="text-sm">{t[22]}</p><label className="block">{t[4]}<input className={field} required name="title" minLength={4} maxLength={160} defaultValue={r?.title}/></label>
 <label className="block">{t[5]}<textarea className={field} rows={9} name="body" required minLength={20} maxLength={18000} defaultValue={r?.body} placeholder={t[cat==="accreditation"?31:["minutes","resolution"].includes(cat)?32:cat==="conflict"?33:34]}/></label>
 <label className="block">{t[6]}<input className={field} name="evidence" minLength={3} maxLength={240} defaultValue={r?.evidence}/></label>
 <label className="block">{t[7]}<input name="due" type="date" className={field} required={["filing","accreditation"].includes(cat)} min="2000-01-01" max="2100-12-31" defaultValue={r?.due??""}/></label>
 {button(r?1:0)}</form>:r&&<><h3 className="text-xl font-bold">{r.title}</h3><p className="whitespace-pre-wrap leading-7">{r.body}</p><p>{t[6]} · {r.evidence||"—"}</p><p>{t[7]} · {r.due||"—"}</p></>}
 </div>
 {r&&(r.own||r.assigned)&&<section className={box+" scroll-mt-28"} id="vault">
 <h2 className="text-xl font-bold">{v[0]}</h2><p>{v[2]}</p>
 {(q.vaultError||!Array.isArray(originals))&&<p className="text-red-800" role="alert">{v[3]}</p>}
 {Array.isArray(originals)&&<>{originals.map(f=><div key={f.id} className="border-t pt-3">
 <a className="font-bold underline" href={path+"/vault?id="+r.id+"&file="+f.id}>{v[4]} · PDF V{f.revision}</a> · {Math.ceil(f.bytes/1024)} KiB · {new Date(f.created).toLocaleDateString(l,{timeZone:"America/Toronto"})}
 <code className="block break-all text-xs">SHA-256 {f.sha256}</code></div>)}
 {editor&&originals.length<4&&<form action={path+"/vault"} method="post" encType="multipart/form-data" className="space-y-3">{ids}
 <input type="file" aria-label={v[1]} name="pdf" accept="application/pdf" required className="block max-w-full"/>
 <button className="rounded-lg bg-sky-800 px-4 py-3 font-bold text-white">{v[1]}</button></form>}</>}
 </section>}
 {r?.own&&r.state==="draft"&&<div className={box}>{!team.length?<p>{t[9]}</p>:<form action={action} className="space-y-3">{ids}<p>{t[30]}</p><label className="block">{t[8]}<select required className={field} name="reviewer" defaultValue=""><option disabled value="">—</option>{team.map(x=><option key={x.id} value={x.id}>{x.name} · {x.id.slice(0,8)}</option>)}</select></label>{button(2)}</form>}</div>}
 {r?.own&&["review","approved"].includes(r.state)&&<form className={box} action={action}>{ids}{note}{button(r.state==="review"?3:7)}</form>}
 {r?.assigned&&r.state==="review"&&<div className={box}>{r.evidence.trim().length>=3?<form action={action} className="space-y-3">{ids}{note}<label className="block"><input name="impartial" value="yes" type="checkbox" required/> {t[11]}</label>{button(6)}</form>:<p>{t[23]}</p>}
 <form className="space-y-3 border-t pt-4" action={action}>{ids}{note}<div className="flex flex-wrap gap-3">{button(4)}{button(5)}</div></form></div>}
 {r&&<section className={box}><h2 className="text-xl font-bold">{t[12]}</h2>
 {r.history.map(v=><details key={v.rev} className="border-t py-3"><summary className="cursor-pointer font-semibold">V{v.rev} · {w.ops[ops.indexOf(v.op)]} · {v.author} · {new Date(v.at).toLocaleString(l,{timeZone:"America/Toronto"})} {v.note&&" — "+v.note}</summary>
 <p className="mt-4 font-bold">{v.title}</p><p className="whitespace-pre-wrap">{v.body}</p><p>{v.evidence} · {v.due}</p></details>)}</section>}
 </>}</div></section>
}

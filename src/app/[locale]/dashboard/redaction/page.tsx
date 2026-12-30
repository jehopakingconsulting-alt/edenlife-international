import {topics} from "@/components/CommunityTopics";
import CountryPicker from "@/components/CountryPicker";
import AlbumInput from "@/components/AlbumInput";
import sharp from "sharp";
import {AlbumView} from "@/components/AlbumView";
import {studio} from "@/lib/portal/dc08r";
import {redirect,notFound} from "next/navigation";
import {identityPreview} from "@/lib/portal/dc08m";
import {localeOf,type Locale} from "@/lib/portal/access";
import {getPortalContext} from "@/lib/portal/server";
import {copy,keys,names,stateLabel,type Post} from "@/lib/portal/dc08r";
export const dynamic="force-dynamic";

async function desk(l:Locale){
 const ctx=await getPortalContext();
 if(ctx.state==="visitor")redirect("/"+l+"/login");
 if(ctx.state==="mfa")redirect("/"+l+"/security");
 if(!identityPreview()||ctx.state!=="allowed"||!["administrator","executive_management"].includes(ctx.role))notFound();
 return ctx.supabase;
}
async function save(l:Locale,f:FormData){
 "use server";
 const db=await desk(l);
 const field=(name:string)=>String(f.get(name)??"").trim();
 const op=field("op");
 const images:string[]=[];
 try{
  const files=f.getAll("photos").filter((x):x is File=>typeof x!=="string"&&x.size>0);
  if(files.length>10||files.length&&(op!=="submit"||field("section")!=="photos"||field("asset")))throw Error();
  for(const file of files){
   if(file.size>85000)throw Error();
   const img=sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:2000000});
   if((await img.metadata()).format!=="webp")throw Error();
   const buf=await img.resize({width:1200,withoutEnlargement:true}).webp({quality:74}).toBuffer();
   if(buf.length>90000)throw Error();
   images.push(buf.toString("base64"));
  }
 }catch{redirect("/"+l+"/dashboard/redaction?result=error")}
 const payload=op==="submit"?{...(images.length?{images}:{}),country:field("country"),department:field("department"),occasion:field("occasion"),section:field("section"),title:field("title"),body:field("body"),asset:field("asset"),lang:field("lang"),album:field("album"),live:f.has("live"),rights:f.has("rights")}:{reason:field("reason"),due:op==="schedule"?field("due")+"Z":null};
 const {error}=await db.rpc("dc08r_write",{op,post:field("id")||null,rev:Number(field("rev")),payload});
 redirect("/"+l+"/dashboard/redaction?result="+(error?"error":"ok"));
}
export default async function Editor({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{result?:string;page?:string}>}){
 const l=localeOf((await params).locale),db=await desk(l),t=copy[l],q=await searchParams;
 const page=Number(q.page??1);
 if(!Number.isInteger(page)||page<1||page>1000)notFound();
 const {data,error}=await db.rpc("dc08r_desk",{pg:page});
 if(error||!data)return <p className="p-10">{t[24]}</p>;
 const rows:Post[]=data.items,action=save.bind(null,l);
 const button="rounded-xl bg-blue-800 px-4 py-3 font-bold text-white";
 const form="grid min-w-0 gap-4 rounded-2xl border bg-white p-5 [&_input]:max-w-full [&_input]:rounded-lg [&_input]:border [&_input]:p-2 [&_select]:border [&_select]:p-2 [&_textarea]:border [&_textarea]:p-2";
 function draft(p?:Post){return <form action={action} className={form}>
 <input type="hidden" name="id" value={p?.id??""}/><input type="hidden" name="rev" value={p?.version??0}/>
 <div className="flex flex-wrap gap-3"><select name="section" aria-label={t[2]} defaultValue={p?.section}>{keys.map((k,i)=><option key={k} value={k}>{names(t)[i]}</option>)}</select>
 <select name="lang" aria-label="FR / EN / ES" defaultValue={p?.lang??l}>{["fr","en","es"].map(x=><option key={x} value={x}>{x.toUpperCase()}</option>)}</select></div>
 <input required name="title" aria-label={t[7]} placeholder={t[7]} minLength={3} maxLength={160} defaultValue={p?.title}/>
 <textarea required name="body" aria-label={t[8]} placeholder={t[8]} rows={5} maxLength={5000} defaultValue={p?.body}/>
 <label>{t[9]} / {t[32]}<input className="block w-full" name="asset" maxLength={40} defaultValue={p?.asset} placeholder="YT-cZWstS9w / 1524178232363-1fb2b075b655"/></label>
 <input name="album" aria-label={t[22]} maxLength={150} defaultValue={p?.album} placeholder={t[22]}/>
 <p>{studio[l][7]}</p>
 <div className="grid gap-2 sm:grid-cols-3">{(["country","department","occasion"] as const).map((key,i)=>key==="country"?<CountryPicker key={key} locale={l} label={studio[l][i]} initial={p?.country??""}/>:<input key={key} name={key} list={key==="occasion"?"topics-"+(p?.id??"new"):undefined} aria-label={studio[l][i]} placeholder={studio[l][i]} maxLength={45} defaultValue={p?.[key]??""}/>)}</div>
 <datalist id={"topics-"+(p?.id??"new")}>{topics[l].map(name=><option key={name} value={name}/>)}</datalist>
 <p className="text-sm text-slate-600">{{fr:"Actualités · Pour annoncer une arrivée validée, choisissez le type dans Événement. Ne publiez aucune donnée personnelle.",en:"News · For confirmed arrivals, choose a type in Event. Do not publish personal information.",es:"Noticias · Para altas confirmadas, elija el tipo en Evento. No publique datos personales."}[l]} {topics[l].join(" · ")}</p>
 <AlbumInput l={l}/>
 <label><input type="checkbox" name="live" defaultChecked={p?.live}/> {t[33]} · TV</label>
 <label><input required type="checkbox" name="rights"/> {t[25]}</label>
 <button className={button} name="op" value="submit">{t[6]}</button></form>}
 return <main className="mx-auto max-w-4xl space-y-5 px-4 py-10 text-blue-950">
 <a className="underline" href={`/${l}/dashboard/media`}>← Media</a>
 <h1 className="text-3xl font-bold">{t[5]}</h1>
 {q.result&&<p role="status">{q.result==="ok"?t[20]:t[21]}</p>}
 <details><summary className="cursor-pointer font-bold">+ {t[6]}</summary>{draft()}</details>
 {rows.length===0&&<p>{t[3]}</p>}
 {rows.slice(0,15).map(p=><article key={p.id} className={form}>
 <p>{names(t)[keys.indexOf(p.section)]} · {p.lang} · {t[stateLabel[p.state]]} · v{p.version} {p.release_at&&new Date(p.release_at).toISOString()} {p.live&&t[33]}</p>
 <h2 className="break-words text-xl font-bold">{p.title}</h2>
 <p className="break-words whitespace-pre-wrap">{p.body}</p><p className="break-words">{p.album}</p>
 {p.asset&&<a className="underline" target="_blank" rel="noreferrer" href={p.section==="photos"?"https://images.unsplash.com/photo-"+p.asset:"https://www.youtube.com/watch?v="+p.asset}>{p.asset} ↗</a>}
 <AlbumView p={p}/>
 {p.reason&&<p>{t[14]} — {p.reason}</p>}
 {p.mine&&p.state==="returned"&&draft(p)}
 {data.dg&&p.state!=="withdrawn"&&p.state!=="returned"&&<form action={action} className="flex flex-wrap items-center gap-3">
 <input type="hidden" name="id" value={p.id}/><input type="hidden" name="rev" value={p.version}/>
 {p.state==="pending"&&!p.mine&&<>
 <button className={button} name="op" value="publish">{t[10]}</button>
 <label>UTC <input type="datetime-local" name="due"/></label><button className={button} name="op" value="schedule">{t[11]}</button></>}
 {p.live&&p.state==="published"&&!p.mine&&!p.ended&&<button className={button} name="op" value={p.on_air?"end":"start"}>{studio[l][p.on_air?4:3]}</button>}
 <input name="reason" aria-label={t[14]} placeholder={t[14]} maxLength={500}/>
 {p.state==="pending"&&!p.mine&&<button name="op" value="return">{t[13]}</button>}
 <button name="op" value="withdraw" className="font-bold text-red-700">{t[12]}</button></form>}
 </article>)}
 {page>1&&<a href={"?page="+(page-1)}>{t[30]} </a>}{rows.length>15&&page<1000&&<a href={"?page="+(page+1)}>{t[29]}</a>}
 </main>
}

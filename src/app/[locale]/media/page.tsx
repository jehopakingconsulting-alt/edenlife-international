import {AlbumView} from "@/components/AlbumView";
import {studio} from "@/lib/portal/dc08r";
import Image from "next/image";
import {Radio,Newspaper,Camera,GraduationCap,Headphones,Library} from "lucide-react";
import {createClient} from "@/lib/supabase/server";
import {identityPreview} from "@/lib/portal/dc08m";
import {localeOf} from "@/lib/portal/access";
import {keys,clips,copy,names,type Post} from "@/lib/portal/dc08r";
import {notFound} from "next/navigation";

export const dynamic="force-dynamic";
const icons=[Radio,Newspaper,Camera,GraduationCap,Headphones,Library];
export default async function Hub({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{section?:string;page?:string}>}){
 const l=localeOf((await params).locale), t=copy[l], base="/"+l+"/media";
 const q=await searchParams, section=keys.find(k=>k===q.section), page=Number(q.page??1);
 if(!Number.isInteger(page)||page<1||page>1000||(q.section&&!section))notFound();
 const link=(p:number)=>base+"?page="+p+(section?"&section="+section:"");
 let posts:Post[]=[],failed=false;
 if(identityPreview()){
  try{
   const db=await createClient();
   const r=await db.rpc("dc08r_feed",{category:section??null,pg:page});
   if(r.error||!Array.isArray(r.data)) failed=true; else posts=r.data;
  }catch{failed=true}
 }else if(process.env.VERCEL_ENV)notFound();
 const title=section?names(t)[keys.indexOf(section)]:t[2];
 const card="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm";
 return <main className="min-h-screen bg-slate-50 text-[#082e5b]">
 <div className="bg-gradient-to-r from-[#041e40] to-[#095793] text-white"><div className="mx-auto max-w-7xl px-5 py-12">
 <a href={`/${l}#media`} className="text-sm underline">← {t[4]}</a>
 <h1 className="mt-6 text-3xl font-black tracking-tight md:text-5xl">EDENLIFE GLOBAL MEDIA</h1>
 <nav className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">{keys.map((k,i)=>{
 const Icon=icons[i];return <a key={k} href={base+"?section="+k} aria-current={k===section?"page":undefined} className={`min-w-0 break-words rounded-xl border border-white/40 p-2 sm:p-4 font-semibold hover:underline ${section===k?"bg-white text-blue-900":"bg-white/10"}`}><Icon className="mb-4"/>{names(t)[i]}</a>})}</nav>
 </div></div>
 <div className="mx-auto max-w-7xl px-5 py-10">
 <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h2 className="text-3xl font-bold">{title}</h2>{section&&<a className="underline" href={base}>{t[2]}</a>}</div>
 {failed&&<p role="alert">{t[24]} · <a href={link(page)}>{t[23]}</a></p>}
 {section==="tv"&&!failed&&!posts.some(p=>p.live&&!p.ended)&&page===1&&<p className="mb-4">{t[35]}</p>}
 <div className="grid items-start gap-5 md:grid-cols-2 lg:grid-cols-3">
 {posts.slice(0,12).map(p=><article key={p.id} className={card}>
 <AlbumView p={p}/>
 {p.live&&p.on_air&&!p.ended&&<p className="bg-red-700 p-3 font-bold text-white">{studio[l][5]}</p>}
 {p.asset&&p.section==="photos"&&<Image src={`https://images.unsplash.com/photo-${p.asset}?w=900&q=80`} alt={p.title} width={900} height={600}/>}
 {p.asset&&p.section!=="photos"&&<Image src={`https://i.ytimg.com/vi/${p.asset}/hqdefault.jpg`} unoptimized alt="" width={480} height={360} className="aspect-video w-full object-cover"/>}
 <div className="space-y-3 break-words p-5"><p className="text-sm font-bold text-blue-700">{names(t)[keys.indexOf(p.section)]} · {p.lang.toUpperCase()} · {new Date(p.release_at).toLocaleDateString(l,{timeZone:"UTC"})}</p>
 <h3 lang={p.lang} className="text-xl font-bold">{p.title}</h3><p>{p.album}</p><p lang={p.lang} className="whitespace-pre-wrap">{p.body}</p>
 {p.asset&&p.section!=="photos"&&<a className="block font-bold underline" href={"https://www.youtube.com/watch?v="+p.asset} target="_blank" rel="noreferrer">{p.ended?studio[l][6]:p.on_air?studio[l][5]:p.live?t[33]:"YouTube"} ↗</a>}</div></article>)}
 {page===1&&(!section||section==="tv")&&clips.map(([id,name,length])=><a key={id} className={card} target="_blank" rel="noreferrer" href={"https://www.youtube.com/watch?v="+id}>
 <Image src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" unoptimized width={480} height={360} className="aspect-video w-full object-cover"/>
 <div className="p-5"><p className="text-sm font-bold text-blue-700">{t[28]} · FR · {length}</p><h3 lang="fr" className="mt-2 text-xl font-bold">{name} ↗</h3></div></a>)}
 {page===1&&(!section||section==="photos")&&<a href={`/${l}/gallery`} className={card}><Image src="https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800&q=80" width={800} height={450} alt={t[26]} className="aspect-video w-full object-cover"/><div className="p-5">{t[26]}<h3 className="mt-2 text-xl font-bold">{t[27]} →</h3></div></a>}
 </div>
 {!failed&&!posts.length&&(page>1||(section&&section!=="tv"&&section!=="photos"))&&<p className="rounded-xl bg-white p-8">{t[3]}</p>}
 <div className="mt-6 flex gap-4 underline">{page>1&&<a href={link(page-1)}>{t[30]}</a>}{posts.length>12&&page<1000&&<a href={link(page+1)}>{t[29]}</a>}</div>
 </div></main>
}

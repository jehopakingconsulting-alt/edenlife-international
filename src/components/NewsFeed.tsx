import Image from "next/image";
import {ArrowRight,Play,Newspaper} from "lucide-react";
import {createClient} from "@/lib/supabase/server";
import {identityPreview} from "@/lib/portal/dc08m";
import {clips,type Post} from "@/lib/portal/dc08r";
import type {Locale} from "@/lib/portal/access";
import {notFound} from "next/navigation";
const words={
 fr:["Actualités et actions d’ELI","D’ici et d’ailleurs","Toutes les actualités","À revoir en vidéo","Le fil est momentanément indisponible.","Aucune nouvelle publication pour le moment.","Lire la suite","Page précédente","Page suivante","Voir la vidéo","Proposer une actualité"],
 en:["ELI news and initiatives","At home and abroad","All news","Watch again","The feed is temporarily unavailable.","No new posts yet.","Read more","Previous page","Next page","Watch video","Suggest a story"],
 es:["Noticias y acciones de ELI","Aquí y en el mundo","Todas las noticias","Volver a ver","El servicio no está disponible temporalmente.","Aún no hay publicaciones nuevas.","Leer más","Página anterior","Página siguiente","Ver vídeo","Proponer una noticia"]
};
export default async function NewsFeed({locale:l,page=1,full=false}:{locale:Locale;page?:number;full?:boolean}){
 if(!Number.isInteger(page)||page<1||page>1000)notFound();
 const t=words[l],base="/"+l+"/blog",Heading=full?"h1":"h2";
 let rows:Post[]=[],failed=false;
 if(identityPreview()){
  try{
   const db=await createClient();
   const r=await db.rpc("dc08r_feed",{category:"news",pg:page});
   if(r.error||!Array.isArray(r.data))failed=true;
   else rows=r.data;
  }catch{failed=true}
 }
 const visible=rows.slice(0,full?12:3);
 return <section id="news" aria-labelledby="news-title" className="scroll-mt-24 bg-[#f1f7fc] text-[#062e58]">
 <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-16">
 <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
 <div><p className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.16em] text-[#1267a9]"><Newspaper size={18}/>{t[1]}</p>
 <Heading id="news-title" className="text-3xl font-extrabold tracking-tight md:text-4xl">{t[0]}</Heading></div>
 <a className="inline-flex items-center gap-2 rounded-full bg-[#0963a8] px-5 py-3 text-sm font-bold text-white hover:bg-blue-900" href={full?"/"+l+"/contact":base}>{full?t[10]:t[2]} <ArrowRight size={16}/></a>
 </div>
 {failed?<p role="status">{t[4]}</p>:!visible.length&&full?<p>{t[5]}</p>:null}
 <div className="grid items-start gap-5 md:grid-cols-2 lg:grid-cols-3">
 {visible.map(p=><article key={p.id} id={"news-"+p.id} className="min-w-0 scroll-mt-28 overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
 {p.asset&&<Image unoptimized src={`https://i.ytimg.com/vi/${p.asset}/hqdefault.jpg`} alt="" width={480} height={360} className="aspect-video w-full object-cover"/>}
 <div className="space-y-3 break-words p-5">
 <p className="text-xs font-bold uppercase text-blue-800"><time dateTime={p.release_at}>{new Date(p.release_at).toLocaleDateString(l,{year:"numeric",month:"long",day:"numeric",timeZone:"America/Toronto"})}</time> · {p.lang.toUpperCase()}</p>
 {(p.country||p.department||p.occasion)&&<p className="text-sm font-semibold">{[p.country,p.department,p.occasion].filter(Boolean).join(" · ")}</p>}
 <h3 className="text-xl font-extrabold" lang={p.lang}>{p.title}</h3>
 <p className={"whitespace-pre-wrap leading-7 text-slate-700 "+(full?"":"line-clamp-3")} lang={p.lang}>{p.body}</p>
 {!full?<a className="block font-bold text-blue-800 underline" href={base+"#news-"+p.id}>{t[6]} →</a>:p.asset&&<a className="block font-bold underline" href={"https://www.youtube.com/watch?v="+p.asset} rel="noreferrer" target="_blank">{t[9]} ↗</a>}
 </div></article>)}
 </div>
 {full&&<div className="mt-5 flex gap-6 font-bold underline">{page>1&&<a href={base+"?page="+(page-1)}>{t[7]}</a>}{rows.length>12&&page<1000&&<a href={base+"?page="+(page+1)}>{t[8]}</a>}</div>}
 {page===1&&(full||!visible.length)&&<div className="mt-5">
 <h3 className="mb-3 text-sm font-bold text-slate-700">{t[3]}</h3>
 <div className="grid gap-4 lg:grid-cols-3">{[clips[2],clips[1],clips[0]].map(([id,title,duration])=>
 <a key={id} href={"https://www.youtube.com/watch?v="+id} rel="noreferrer" target="_blank" className="group flex min-w-0 items-center gap-3 rounded-2xl border border-blue-100 bg-white p-3 shadow-sm hover:border-blue-500">
 <div className="relative w-24 shrink-0 overflow-hidden rounded-xl sm:w-32 lg:w-24 xl:w-32">
 <Image src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" width={480} height={360} unoptimized referrerPolicy="no-referrer" className="aspect-[4/3] object-cover"/>
 <span className="absolute inset-0 grid place-items-center bg-black/20"><Play size={32} fill="white" className="rounded-full bg-black/65 p-2 text-white"/></span></div>
 <span className="min-w-0 text-sm font-bold group-hover:underline"><span className="mb-1 block text-xs font-semibold text-[#1267a9]">FR · {duration}</span><span lang="fr">{title}</span></span></a>)}</div>
 </div>}
 </div></section>
}

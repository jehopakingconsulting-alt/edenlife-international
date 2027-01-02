"use client";
import {useEffect,useRef,useState} from "react";
import {ArrowRight,ChevronLeft,ChevronRight,Pause,Play,Users,X} from "lucide-react";
import Image from "next/image";
import type {Locale} from "@/lib/portal/access";
import {topics} from "./CommunityTopics";

const labels={
 fr:["Précédent","Pause","Reprendre","Suivant","Vie de la communauté","Communauté","Fermer","Aucune arrivée annoncée dans les dernières actualités.","Rejoindre la communauté","Annonces momentanément indisponibles."],
 en:["Previous","Pause","Resume","Next","Community activity","Community","Close","No arrivals announced in recent news.","Join the community","Announcements temporarily unavailable."],
 es:["Anterior","Pausa","Reanudar","Siguiente","Vida de la comunidad","Comunidad","Cerrar","No hay nuevas incorporaciones en las últimas noticias.","Únete a la comunidad","Anuncios temporalmente no disponibles."]
};
type Story={key:string;lang:string;image:string;title:string;body:string;action:string;url:string;tag:string;badge:string;date:string};
export function Spotlight({stories,locale}:{stories:Story[];locale:Locale}){
 const [index,setIndex]=useState(0),[play,setPlay]=useState(true),[visible,setVisible]=useState(false),[hover,setHover]=useState(false);
 const root=useRef<HTMLElement>(null),touch=useRef<number|null>(null);
 const t=labels[locale],count=stories.length;
 useEffect(()=>{
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  function sync(){if(motion.matches)setPlay(false)}
  sync();motion.addEventListener("change",sync);
  const io=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{threshold:.2});
  if(root.current)io.observe(root.current);
  return ()=>{io.disconnect();motion.removeEventListener("change",sync)};
 },[]);
 useEffect(()=>{
  if(!visible||!play||hover)return;
  const timer=setInterval(()=>{if(!document.hidden)setIndex(i=>(i+1)%count)},6500);
  return ()=>clearInterval(timer);
 },[visible,play,hover,count]);
 function step(n:number){setPlay(false);setIndex(i=>(i+n+count)%count)}
 const control="grid size-11 place-items-center rounded-full border border-white/50 bg-[#05254b]/90 text-white hover:bg-sky-800 focus-visible:outline-amber-300";
 return <article ref={root} aria-label={stories[0].badge} className="relative min-w-0 overflow-hidden rounded-2xl bg-[#062b55] text-white shadow-md lg:row-span-2"
 onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)}
 onFocus={e=>{if(e.target.matches(":focus-visible"))setPlay(false)}}
 onKeyDown={e=>{if(["ArrowRight","ArrowLeft"].includes(e.key)){e.preventDefault();step(e.key==="ArrowRight"?1:-1)}}}
 onTouchStart={e=>{touch.current=e.touches[0].clientX}}
 onTouchEnd={e=>{if(touch.current!==null){const d=e.changedTouches[0].clientX-touch.current;if(Math.abs(d)>55)step(d<0?1:-1)}touch.current=null}}>
 <div className="flex h-full touch-pan-y transition-transform duration-500 ease-out motion-reduce:transition-none" style={{transform:"translateX(-"+index*100+"%)"}} aria-live={play?"off":"polite"}>
 {stories.map((c,i)=><a key={c.key} href={c.url} inert={i!==index} aria-label={c.title} className="group flex w-full min-w-0 shrink-0 flex-col rounded-2xl focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-amber-300">
 <div className={c.key==="voeux-2027"&&locale==="fr"?"relative w-full shrink-0 aspect-[2/1]":"relative min-h-48 flex-1 overflow-hidden sm:min-h-72"}>
 <Image fill unoptimized alt="" src={c.image} referrerPolicy="no-referrer" className={c.key==="voeux-2027"?"object-contain":"object-cover motion-safe:transition-transform motion-safe:duration-500 group-hover:scale-105"} style={{objectPosition:c.image.includes("solaire")?"82% center":c.image.includes("pasteurs")?"70% 36%":"center"}}/>
 {c.key!=="voeux-2027"&&<div className="absolute inset-0 bg-gradient-to-t from-[#062b55] via-transparent to-transparent"/>}
 </div>
 <div className="p-5 pb-5 sm:px-8 sm:pb-5">
 <p className="mb-3 flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wide text-sky-200"><span className="rounded-md bg-amber-300 px-2 py-1 text-blue-950">{c.badge}</span>{c.date&&<time dateTime={c.date}>{new Date(c.date).toLocaleDateString(locale,{timeZone:"America/Toronto"})}</time>}{c.tag}</p>
 <h3 lang={c.lang} className="break-words text-2xl font-extrabold leading-tight md:text-3xl">{c.title}</h3>
 <p lang={c.lang} className="mt-3 line-clamp-3 break-words text-sm leading-6 text-blue-50">{c.body}</p>
 <span className="mt-5 inline-flex min-h-8 max-w-[calc(100%_-_9rem)] items-center gap-2 text-sm font-bold text-sky-200 underline underline-offset-4">{c.action}<ArrowRight size={16}/></span>
 </div></a>)}
 </div>
 <div className="absolute bottom-4 right-3 flex gap-2">
 <button className={control} aria-label={t[0]} onClick={()=>step(-1)}><ChevronLeft size={20}/></button>
 <button className={control} aria-label={play?t[1]:t[2]} onClick={()=>{setHover(false);setPlay(!play)}}>{play?<Pause size={17}/>:<Play size={17}/>}</button>
 <button className={control} aria-label={t[3]} onClick={()=>step(1)}><ChevronRight size={20}/></button>
 </div></article>
}

export function CommunityActivity({events,locale,failed}:{events:{id:string;date:string;kind:number}[];locale:Locale;failed:boolean}){
 const dialog=useRef<HTMLDialogElement>(null),t=labels[locale];
 return <>
 <button type="button" aria-haspopup="dialog" aria-label={t[4]} onClick={()=>dialog.current?.showModal()} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-amber-300 px-6 py-3 text-sm font-bold text-blue-950 shadow-sm hover:bg-amber-200">
 <Users size={19}/>{t[4]}
 {events.length>0&&<span aria-hidden className="size-2 rounded-full bg-emerald-800"/>}</button>
 <dialog ref={dialog} aria-labelledby="community-title" className="fixed inset-0 m-auto text-left max-h-[80dvh] w-[min(420px,92vw)] overflow-auto rounded-2xl bg-white p-6 text-[#062b55] shadow-2xl backdrop:bg-slate-950/50">
 <div className="flex items-center justify-between gap-3"><h2 id="community-title" className="text-xl font-bold">{t[4]}</h2>
 <button aria-label={t[6]} className="grid size-11 shrink-0 place-items-center rounded-full bg-sky-50" onClick={()=>dialog.current?.close()}><X size={20}/></button></div>
 {!events.length?<p className="my-5 text-slate-600">{failed?t[9]:t[7]}</p>:<ul className="my-4 divide-y">{events.map(e=><li key={e.id}><a href={"/"+locale+"/actualites#news-"+e.id} className="flex items-center gap-3 py-4 hover:underline"><Users size={18}/><span className="grow font-semibold">{topics[locale][e.kind]}<time dateTime={e.date} className="block text-xs text-slate-600">{new Date(e.date).toLocaleDateString(locale,{dateStyle:"long",timeZone:"America/Toronto"})}</time></span><ArrowRight size={17}/></a></li>)}</ul>}
 <a href="#network" onClick={()=>dialog.current?.close()} className="inline-flex items-center gap-2 rounded-full bg-[#0963a8] px-5 py-3 text-sm font-bold text-white">{t[8]}<ArrowRight size={16}/></a>
 </dialog></>
}

"use client";

import Image from "next/image";
import { useLocale } from "next-intl";
import { useRef, useState } from "react";
import { ArrowUpRight, Play, X, Expand } from "lucide-react";

import { clips as videos, copy, keys, names } from "@/lib/portal/dc08r";

const labels = {
  fr: ["Vidéos à la demande","Charger le lecteur YouTube","Voir sur YouTube","Galerie photos","Photos d’illustration","Toutes les photos","Autres rubriques médias","Actualités","Événements","Archives","Fermer","Vidéos","Formation","Conférence","Travail en équipe"],
  en: ["On demand","Load YouTube player","Watch on YouTube","Photo gallery","Illustrative photos","All photos","More media","News","Events","Archives","Close","Videos","Training","Conference","Teamwork"],
  es: ["Vídeos a la carta","Cargar el reproductor de YouTube","Ver en YouTube","Galería de fotos","Fotos ilustrativas","Todas las fotos","Más secciones multimedia","Noticias","Eventos","Archivos","Cerrar","Vídeos","Formación","Conferencia","Trabajo en equipo"],
};
function useMediaLabels(){
  const lang = useLocale();
  const locale = lang==="es"||lang==="en" ? lang : "fr";
  return {locale,t:labels[locale]} as const;
}

export function MediaLinks(){
  const {locale,t}=useMediaLabels();
  return <nav aria-label={t[6]} className="flex flex-wrap items-center gap-3 py-6 text-sm font-bold">
    <span className="mr-2">{t[6]}</span>
    {["#media","gallery","actualites","events","#archives"].map((path,i)=>
      <a key={path} href={`/${locale}/${path}`.replace("/#","#")} className="rounded-full border border-blue-200 bg-white px-4 py-3 text-blue-900 hover:bg-blue-50">
        {t[[11,3,7,8,9][i]]} ↗
      </a>)}
  </nav>;
}

export default function PublicMedia(){
  const {locale,t}=useMediaLabels();
  const [playing,setPlaying]=useState<number|null>(null);
  const [photo,setPhoto]=useState<number|null>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const photos=["1524178232363-1fb2b075b655","1540575467063-178a50c2df87","1552664730-d307ca884978"];
  const url=(i:number,width:number)=>`https://images.unsplash.com/photo-${photos[i]}?auto=format&w=${width}&q=78`;
  return <section id="media" aria-labelledby="media-title" className="scroll-mt-24 bg-white text-[#072d55]">
    <div className="mx-auto max-w-7xl px-5 py-16">
      <p className="text-xs font-extrabold uppercase tracking-[.2em] text-blue-700">{t[0]} · FR</p>
      <h2 id="media-title" className="mt-3 mb-8 text-3xl font-black tracking-tight md:text-5xl">EDENLIFE GLOBAL MEDIA <span className="text-[#1267b1]">LIVE</span></h2>
      <div className="grid gap-5 lg:grid-cols-[2.25fr_1fr]">
        {videos.map(([id,title,duration],i)=>
          <article key={id} className={`min-w-0 overflow-hidden rounded-2xl ${i===0?"lg:row-span-2 bg-[#082e5b] text-white":"bg-slate-100"}`}>
            {playing===i ? <iframe key={id} className="aspect-video w-full" title={title} src={`https://www.youtube-nocookie.com/embed/${id}`} referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen/> :
              <button type="button" aria-label={t[1]+" · "+title} onClick={()=>setPlaying(i)} className="group relative block aspect-video w-full cursor-pointer overflow-hidden bg-slate-900 text-white focus-visible:outline-offset-[-4px]">
                <Image src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" fill unoptimized referrerPolicy="no-referrer" className="object-cover opacity-90 motion-safe:transition-transform group-hover:scale-105"/>
                <span className="absolute inset-0 grid place-items-center"><Play fill="currentColor" size={54} className="rounded-full bg-blue-800/95 p-4 group-hover:bg-blue-600"/></span>
                <span className="absolute right-3 bottom-3 rounded bg-black/85 px-2 py-1 text-xs">{duration}</span>
              </button>}
            <div className={i===0?"p-6":"p-4"}>
              <h3 lang="fr" className={i===0?"text-2xl font-bold md:text-3xl":"font-bold"}>{title}</h3>
              <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold underline underline-offset-4">
                <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer">{t[2]} <ArrowUpRight size={16} className="inline"/></a>
                {playing===i&&<button onClick={()=>setPlaying(null)}>{t[10]}</button>}
              </div>
            </div>
          </article>)}
      </div>
      <div className="mt-12 mb-5 flex flex-wrap items-center justify-between gap-4">
        <div><h3 className="text-3xl font-bold">{t[3]}</h3><p className="mt-1 text-sm text-slate-600">{t[4]}</p></div>
        <a className="font-bold text-blue-700 underline" href={`/${locale}/gallery`}>{t[5]} →</a>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((id,i)=><button key={id} onClick={()=>{setPhoto(i);dialog.current?.showModal()}} className={`relative aspect-[3/2] overflow-hidden rounded-xl bg-slate-100 ${i===0?"col-span-2 sm:col-span-1":""}`}>
          <Image src={url(i,720)} fill alt={t[i+12]} className="object-cover"/><Expand size={34} className="absolute right-2 bottom-2 rounded-full bg-black/65 p-2 text-white"/>
        </button>)}
      </div>
      <dialog ref={dialog} aria-label={t[(photo??0)+12]} className="m-auto max-w-[92vw] rounded-xl bg-slate-950 text-white backdrop:bg-black/80" onClose={()=>setPhoto(null)}>
        <form method="dialog"><button aria-label={t[10]} className="float-right p-3"><X/></button></form>
        {photo!==null && <Image src={url(photo,1200)} alt={t[(photo??0)+12]} width={1200} height={800} className="max-h-[75vh] object-contain"/>}
      </dialog>
      <div className="mt-8 rounded-2xl bg-[#082e5b] p-6 text-white"><a href={`/${locale}/media`} className="text-xl font-bold">{copy[locale][34]} →</a><div className="mt-4 flex flex-wrap gap-3">{keys.map((k,i)=><a key={k} className="rounded-xl border border-sky-300 px-4 py-3 hover:bg-blue-700" href={`/${locale}/media?section=${k}`}>{names(copy[locale])[i]}</a>)}</div></div>
      <MediaLinks/>
    </div>
  </section>;
}

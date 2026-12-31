"use client";

import Image from "next/image";
import {ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play} from "lucide-react";
import {useEffect, useRef, useState} from "react";
import type {Locale} from "@/lib/portal/access";

const stories = [
  {
    image:"/eli/marathon.webp", position:"50% 35%", path:"actualites/marathon-avenir-2026",
    fr:["Message de la présidence","Marathon de l’Avenir 2026","Le tirage est reporté au 25 avril 2027. Consultez les nouvelles modalités pour les participants.","Lire le communiqué"],
    en:["From the President","Marathon de l’Avenir 2026","The draw has moved to April 25, 2027. Read the updated arrangements for participants.","Read the announcement"],
    es:["Mensaje de la presidencia","Marathon de l’Avenir 2026","El sorteo se traslada al 25 de abril de 2027. Consulte las novedades para los participantes.","Leer el comunicado"]
  },
  {
    image:"/images/formation-solaire.webp", position:"85% 50%", path:"elearning",
    fr:["EDENLIFE Academy","Se former pour agir","Du numérique à l’entrepreneuriat, explorez les compétences à développer au service de votre communauté.","Explorer les formations"],
    en:["EDENLIFE Academy","Skills for community action","From digital skills to entrepreneurship, discover learning paths that can help you serve your community.","Explore training"],
    es:["EDENLIFE Academy","Formarse para actuar","Desde las competencias digitales hasta el emprendimiento, descubra cómo contribuir a su comunidad.","Explorar la formación"]
  },
  {
    image:"/eden/canada.webp", position:"50% 50%", path:"actualites/canada-2027",
    fr:["Canada 2027 · Mission AGAPE","Formation biblique holistique","Comment accompagner les familles au quotidien ? Découvrez le programme destiné aux pasteurs d’Haïti.","Découvrir le programme"],
    en:["Canada 2027 · Mission AGAPE","Holistic Bible training","How can churches support families in everyday life? Discover the program for pastors from Haiti.","Explore the program"],
    es:["Canadá 2027 · Mission AGAPE","Formación bíblica holística","¿Cómo acompañar a las familias en su vida diaria? Conozca el programa para pastores de Haití.","Conocer el programa"]
  },
  {
    image:"/eden/pasteurs.webp", position:"50% 43%", path:"blog/transmission",
    fr:["Regards d’ELI","Quand un bénévole passe le relais","Trois questions à poser pour transmettre un projet sans perdre de vue les engagements pris avec la communauté.","Lire l’article"],
    en:["ELI perspectives","When a volunteer hands over a project","Three questions to help a new volunteer take over while keeping promises made to the community.","Read the article"],
    es:["Miradas de ELI","Cuando un voluntario entrega el relevo","Tres preguntas para dar continuidad a un proyecto y respetar los compromisos con la comunidad.","Leer el artículo"]
  }
];
const labels={
  fr:["Messages d’ELI","Précédent","Suivant","Suspendre le défilement","Lancer le défilement","Nouvel onglet"],
  en:["ELI messages","Previous","Next","Pause slideshow","Play slideshow","New tab"],
  es:["Mensajes de ELI","Anterior","Siguiente","Pausar presentación","Iniciar presentación","Nueva pestaña"]
};

export default function DonationStories({locale}:{locale:Locale}){
  const region=useRef<HTMLElement>(null);
  const [index,select]=useState(0);
  const [playing,play]=useState(false);
  const [inView,show]=useState(false);
  const [hover,hold]=useState(false);
  const t=labels[locale];
  const running=playing&&inView&&!hover;

  useEffect(()=>{
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    const preference=()=>play(!motion.matches);
    preference();
    motion.addEventListener("change",preference);
    let visible=false;
    const update=()=>show(visible&&!document.hidden);
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.intersectionRatio>=0.35;
      update();
    },{threshold:[0,0.35]});
    observer.observe(region.current!);
    document.addEventListener("visibilitychange",update);
    return ()=>{
      observer.disconnect();
      document.removeEventListener("visibilitychange",update);
      motion.removeEventListener("change",preference);
    };
  },[]);
  useEffect(()=>{
    if(!running)return;
    const id=window.setInterval(()=>select(i=>(i+1)%stories.length),8000);
    return ()=>window.clearInterval(id);
  },[running]);

  function change(step:number){
    play(false);
    select(i=>(i+step+stories.length)%stories.length);
  }
  const control="grid size-11 place-items-center rounded-full border border-white/25 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-amber-300";
  return <section ref={region} aria-label={t[0]} data-stories
    onPointerEnter={e=>{if(e.pointerType==="mouse")hold(true)}} onPointerLeave={()=>hold(false)}
    onFocus={e=>{if(e.target.matches(":focus-visible"))play(false)}}
    className="mx-auto flex min-h-[510px] max-w-md flex-col overflow-hidden rounded-2xl bg-[#06274c] text-white shadow-md lg:max-w-none">
    <div className="relative h-56 overflow-hidden">
      {stories.map((story,i)=><Image key={story.path} fill alt="" src={story.image}
        sizes="(min-width:1024px) 350px, 100vw" style={{objectPosition:story.position}}
        className={"object-cover motion-safe:transition-opacity motion-safe:duration-700 "+(i===index?"opacity-100":"opacity-0")}/>)}
      <div className="absolute inset-0 bg-linear-to-t from-[#06274c] via-transparent to-black/20"/>
      <p className="absolute left-4 top-4 rounded-full bg-[#061f40]/90 px-3 py-1.5 text-xs font-bold text-white">{t[0]}</p>
    </div>
    <div aria-live={running?"off":"polite"} aria-atomic="true" className="relative -mt-3 grid flex-1 px-5">
      {stories.map((current,i)=>{
        const [tag,title,description,action]=current[locale];
        return <div key={current.path} aria-hidden={i!==index}
          className={"col-start-1 row-start-1 flex flex-col "+(i===index?"visible":"invisible")}>
      <p className="text-[11px] font-extrabold uppercase tracking-[.12em] text-amber-300">{tag}</p>
      <h3 className="mt-2 text-2xl font-extrabold leading-7">{title}</h3>
      <p className="mb-4 mt-3 text-sm leading-5 text-sky-50">{description}</p>
      <a href={"/"+locale+"/"+current.path} target="_blank" rel="noopener noreferrer"
        className="mt-auto inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-amber-300 px-4 py-2 text-sm font-bold text-[#06274c] hover:bg-amber-200">
        {action}<ArrowUpRight size={17} aria-hidden/><span className="sr-only"> ({t[5]})</span>
      </a>
        </div>;
      })}
    </div>
    <div className="mx-5 mt-4 flex items-center justify-between border-t border-white/20 py-3">
      <span className="text-sm font-bold tabular-nums">0{index+1} <span className="text-sky-200">/ 0{stories.length}</span></span>
      <div className="flex gap-2">
        <button type="button" className={control} aria-label={t[1]} onClick={()=>change(-1)}><ChevronLeft size={18}/></button>
        <button type="button" className={control} aria-label={playing?t[3]:t[4]} onClick={()=>play(v=>!v)}>{playing?<Pause size={16}/>:<Play size={16}/>}</button>
        <button type="button" className={control} aria-label={t[2]} onClick={()=>change(1)}><ChevronRight size={18}/></button>
      </div>
    </div>
  </section>
}

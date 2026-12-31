"use client";

import {ArrowUp} from "lucide-react";
import {useLocale} from "next-intl";
import {usePathname} from "next/navigation";
import {useEffect, useState} from "react";

const labels={fr:"Retour en haut",en:"Back to top",es:"Volver arriba"};

export default function BackToTop(){
 const path=usePathname();
 const locale=useLocale() as keyof typeof labels;
 const [visible,setVisible]=useState(false);
 // The landing page already owns its floating controls.
 const home=/^\/(fr|en|es)\/?$/.test(path);
 useEffect(()=>{
   if(home)return;
   const update=()=>setVisible(window.scrollY>Math.min(360,window.innerHeight/2));
   update();
   window.addEventListener("scroll",update,{passive:true});
   window.addEventListener("resize",update);
   return ()=>{
     window.removeEventListener("scroll",update);
     window.removeEventListener("resize",update);
   };
 },[home,path]);
 if(home||!visible)return null;
 function goUp(){
   document.getElementById("page-content")?.focus({preventScroll:true});
   window.scrollTo({top:0,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
 }
 return <button type="button" title={labels[locale]} aria-label={labels[locale]} onClick={goUp}
  className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-3 z-40 grid size-12 place-items-center rounded-full border border-sky-200 bg-white text-[#1267b1] shadow-lg transition-colors hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 sm:left-5 print:hidden">
  <ArrowUp size={20} aria-hidden/>
 </button>;
}

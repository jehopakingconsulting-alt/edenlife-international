"use client";
import {useRef,useState,useEffect} from "react";
import {ArrowUpRight,Plus,X,ShoppingBag} from "lucide-react";
import type {Locale} from "@/lib/portal/access";
const labels={
 fr:["Agir","Devenir membre","S’inscrire à l’infolettre","Devenir ambassadeur","Espace partenaires","Faire un don","Nous contacter","Ouvrir ELI"],
 en:["Take action","Become a member","Subscribe to the newsletter","Become an ambassador","Partner hub","Donate","Contact us","Open ELI"],
 es:["Participar","Ser miembro","Suscribirse al boletín","Ser embajador","Espacio de socios","Donar","Contacto","Abrir ELI"]
};
export default function QuickActions({locale,chat}:{locale:Locale;chat:()=>void}){
 const [open,set]=useState(false);
 const box=useRef<HTMLDivElement>(null),toggle=useRef<HTMLButtonElement>(null);
 const t=labels[locale];
 useEffect(()=>{
  if(!open)return;
  const dismiss=(event:Event)=>{if(!box.current?.contains(event.target as Node))set(false)};
  document.addEventListener("pointerdown",dismiss);document.addEventListener("focusin",dismiss);
  return ()=>{document.removeEventListener("pointerdown",dismiss);document.removeEventListener("focusin",dismiss)};
 },[open]);
 const row="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm font-bold text-[#07366d] hover:bg-sky-50 focus-visible:bg-sky-50";
 return <div ref={box} onKeyDown={e=>{if(e.key==="Escape"){set(false);toggle.current?.focus()}}}>
 <button ref={toggle} aria-controls={open?"quick-actions":undefined} aria-expanded={open} onClick={()=>set(!open)}
 className="flex min-h-12 items-center gap-1 rounded-full border border-white bg-amber-300 px-4 font-extrabold text-blue-950 shadow-lg hover:bg-amber-200">
 {open?<X size={18}/>:<Plus size={18}/>}{t[0]}</button>
 {open&&<nav id="quick-actions" aria-label={t[0]} className="absolute bottom-full right-0 mb-3 max-h-[calc(100dvh-8rem)] w-[min(340px,calc(100vw-2rem))] overflow-auto rounded-2xl border border-blue-100 bg-white p-3 shadow-2xl">
 <a href={"/"+locale+"/store"} className="mb-2 flex items-center gap-3 rounded-xl bg-[#07366d] p-4 text-white hover:bg-blue-900">
 <ShoppingBag size={24} className="shrink-0 text-amber-300"/>
 <span><strong className="block tracking-wide">ELI STORE</strong><span className="text-xs text-sky-100">{{fr:"La boutique solidaire",en:"Shop for community impact",es:"La tienda solidaria"}[locale]}</span></span>
 <ArrowUpRight className="ml-auto shrink-0" size={18}/></a>
 {["register","#newsletter","ambassadors","partenaires","donate","contact"].map((path,i)=>
 <a key={path} className={row+(i===1?" bg-sky-100":"")} href={i===1?path:"/"+locale+"/"+path} onClick={()=>{set(false);if(i===1)requestAnimationFrame(()=>document.querySelector<HTMLInputElement>("#newsletter input[type=email]")?.focus({preventScroll:true}))}}>{t[i+1]}<ArrowUpRight size={16}/></a>)}
 <button className={row} onClick={()=>{set(false);chat()}}>{t[7]}<ArrowUpRight size={16}/></button>
 </nav>}
 </div>
}

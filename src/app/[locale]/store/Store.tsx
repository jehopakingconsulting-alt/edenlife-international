"use client";
import mail from "@/lib/mailboxes.json";

import {useState,useRef,useEffect} from "react";
import {ShoppingBag,Plus,Minus,Trash2,CheckCircle2} from "lucide-react";
import StoreArt from "@/components/StoreArt";
import {useAuth} from "@/components/AuthProvider";
import {codes,commitment,names,validBasket,type Basket,type Code} from "@/lib/store";
import type {Locale} from "@/lib/portal/access";
const words={
 fr:["La boutique solidaire","Collection à l’étude","Ces visuels sont des exemples. Demandez les prix, les disponibilités et les frais de livraison avant de vous décider.","Ajouter","Ma sélection","Votre sélection est vide.","Retirer","Nom complet","Courriel","J’accepte qu’EDENLIFE utilise ces renseignements pour répondre à ma demande.","Demander les prix","Sans engagement. Aucune commande ni aucun paiement à cette étape.","Demande enregistrée. Notre équipe pourra vous répondre par courriel.","Envoi impossible. Votre sélection est conservée. Réessayez ou écrivez à","Les bénéfices nets correspondent à ce qui reste après déduction des coûts de la boutique.","Accueil","Mon espace","Quantité","Articles proposés","Réduire","Augmenter"],
 en:["Shop for community impact","Proposed collection","These illustrations are examples. Ask about prices, availability and shipping before deciding.","Add","My selection","Your selection is empty.","Remove","Full name","Email","I agree that EDENLIFE may use these details to respond to my request.","Request pricing","No commitment. This does not place an order or take payment.","Request received. Our team can respond by email.","Unable to send. Your selection was kept. Try again or email","Net profits are what remains after store costs are deducted.","Home","My space","Quantity","Featured items","Decrease","Increase"],
 es:["La tienda solidaria","Colección propuesta","Las imágenes son ilustrativas. Consulte precios, disponibilidad y gastos de envío antes de decidir.","Añadir","Mi selección","Su selección está vacía.","Quitar","Nombre completo","Correo electrónico","Acepto que EDENLIFE utilice estos datos para responder a mi solicitud.","Solicitar precios","Sin compromiso. No se realiza ningún pedido ni pago en esta etapa.","Solicitud registrada. Nuestro equipo podrá responderle por correo.","No se pudo enviar. Conservamos su selección. Inténtelo de nuevo o escriba a","Los beneficios netos son lo que queda al descontar los gastos de la tienda.","Inicio","Mi espacio","Cantidad","Artículos propuestos","Reducir","Aumentar"]
};
const key="eli-store-v1";
export default function Store({locale:l}:{locale:Locale}){
 const {user,profile}=useAuth(),t=words[l],p=names[l];
 const [items,set]=useState<Basket>({}),[status,show]=useState("loading");
 const ref=useRef(""),result=useRef<HTMLParagraphElement>(null);
 useEffect(()=>{
  let saved:unknown;
  try{saved=JSON.parse(sessionStorage.getItem(key)||"null")}catch{}
  if(validBasket(saved))set(saved);
  show("ready");
 },[]);
 const count=codes.reduce((sum,c)=>sum+(items[c]||0),0);
 const busy=status==="sending"||status==="loading";
 function change(c:Code,n:number){
  const next={...items};
  if(n>0)next[c]=Math.min(n,20);else delete next[c];
  try{sessionStorage.setItem(key,JSON.stringify(next))}catch{}
  set(next);ref.current="";show("ready");
 }
 const input="mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-normal";
 return <div className="bg-[#f3f7fa] pb-16 text-[#082e5b]">
 <div className="bg-gradient-to-br from-[#041f40] to-[#0b5591] text-white">
 <div className="mx-auto max-w-7xl px-5 py-10 sm:px-9 sm:py-14">
 <div className="flex flex-wrap items-center justify-between gap-3">
 <a href={"/"+l} className="text-sm underline underline-offset-4">← {t[15]}</a>
 {user&&<a className="text-sm underline" href={"/"+l+"/dashboard"}>{t[16]}</a>}
 <a href="#basket" className="flex items-center gap-2 rounded-full bg-amber-300 px-4 py-3 text-sm font-bold text-blue-950"><ShoppingBag size={17}/>{t[4]} · {count}</a></div>
 <p className="mt-8 text-sm font-bold uppercase tracking-[.18em] text-amber-300">{t[0]}</p>
 <h1 className="my-4 text-5xl font-black tracking-tight sm:text-7xl">ELI STORE</h1>
 <p className="max-w-3xl text-lg leading-relaxed sm:text-xl">{commitment[l]}</p>
 <p className="mt-3 max-w-2xl text-sm text-sky-100">{t[14]}</p></div></div>
 <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:px-9 lg:grid-cols-[1fr_330px]">
 <section className="min-w-0"><h2 className="text-2xl font-bold">{t[1]}</h2>
 <p className="mt-2 max-w-2xl text-slate-600">{t[2]}</p>
 <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
 {codes.map(c=><article key={c} className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm">
 <StoreArt code={c}/><div className="flex flex-1 flex-col gap-4 p-4">
 <h3 className="flex-1 text-lg font-bold">{p[c]}</h3>
 <button disabled={busy||items[c]===20} aria-label={t[3]+" · "+p[c]} onClick={()=>change(c,(items[c]||0)+1)} className="flex min-h-12 items-center justify-center gap-1 rounded-xl bg-[#1267b1] px-2 font-bold text-white hover:bg-blue-900 disabled:opacity-60"><Plus size={18}/>{t[3]} {items[c]?"("+items[c]+")":""}</button></div></article>)}
 </div></section>
 <aside id="basket" className="min-w-0 self-start rounded-3xl bg-white p-5 shadow-sm">
 <h2 className="flex items-center gap-3 text-xl font-bold" aria-live="polite"><ShoppingBag size={21}/>{t[4]} ({count})</h2>
 {status==="sent"?<p tabIndex={-1} ref={result} role="status" className="mt-5 rounded-xl bg-green-50 p-4 text-green-900"><CheckCircle2 className="mb-2"/>{t[12]}</p>:!count?<p className="mt-5 text-slate-600">{t[5]}</p>:
 <form method="post" onChange={()=>{ref.current=""}} onSubmit={async e=>{
  e.preventDefault();if(busy)return;
  const data=new FormData(e.currentTarget);show("sending");
  try{
   ref.current ||= crypto.randomUUID();
   const res=await fetch("/api/store",{method:"POST",headers:{"Content-Type":"application/json"},
     body:JSON.stringify({items,locale:l,ref:ref.current,name:data.get("name"),email:data.get("email"),consent:data.has("consent"),website:data.get("website")}),signal:AbortSignal.timeout(15000)});
   if(!res.ok||!(await res.json()).received)throw new Error();
   try{sessionStorage.removeItem(key)}catch{}
   set({});show("sent");requestAnimationFrame(()=>result.current?.focus());
  }catch{show("error")}
 }}>
 <fieldset disabled={busy} className="mt-5 min-w-0 space-y-4 text-sm font-semibold">
 {codes.filter(c=>items[c]).map(c=><div key={c} className="border-b border-slate-200 pb-2">
 <p>{p[c]}</p><div className="flex items-center gap-2">
 <button type="button" className="size-11 rounded-xl bg-slate-100" onClick={()=>change(c,items[c]!-1)} aria-label={t[19]+" · "+p[c]}><Minus className="mx-auto" size={16}/></button>
 <span className="min-w-6 text-center">{items[c]}</span>
 <button type="button" disabled={items[c]===20} className="size-11 rounded-xl bg-slate-100 disabled:opacity-40" onClick={()=>change(c,items[c]!+1)} aria-label={t[20]+" · "+p[c]}><Plus className="mx-auto" size={16}/></button>
 <button type="button" className="ml-auto size-11 text-red-800" aria-label={t[6]+" · "+p[c]} onClick={()=>change(c,0)}><Trash2 className="mx-auto" size={17}/></button></div></div>)}
 <label className="block">{t[7]}<input className={input} name="name" autoComplete="name" minLength={2} maxLength={120} required defaultValue={[profile?.first_name,profile?.last_name].filter(Boolean).join(" ")}/></label>
 <label className="block">{t[8]}<input className={input} name="email" type="email" autoComplete="email" maxLength={254} required defaultValue={user?.email}/></label>
 <input hidden name="website" autoComplete="off"/>
 <label className="flex gap-2 font-normal"><input type="checkbox" name="consent" className="mt-1 size-4 shrink-0" required/>{t[9]}</label>
 <p className="font-normal text-slate-600">{t[11]}</p>
 {status==="error"&&<p role="alert" className="break-words text-red-800">{t[13]} <a href={"mailto:"+mail.contact+"?subject=ELI%20STORE"} className="underline">{mail.contact}</a>.</p>}
 <button className="min-h-12 w-full rounded-xl bg-amber-300 px-3 font-bold text-blue-950 hover:bg-amber-200">{busy?"…":t[10]}</button>
 </fieldset></form>}
 </aside></div></div>
}

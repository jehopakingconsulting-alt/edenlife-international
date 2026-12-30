"use client";
import {useActionState,useState} from "react";
import Image from "next/image";
import {attachment,renew,changeCard} from "./actions";
import type {Locale} from "@/lib/portal/access";
const words={
fr:["Photo du titulaire","Justificatif","Afficher","Masquer","Enregistrer","Image absente ou inaccessible.","Opération refusée. Vérifiez le fichier, la disponibilité et vos droits.","Enregistré","Renouveler le mandat","Nouvelle échéance UTC, prolongation maximale d’un an","Je confirme cette prolongation.","Imprimer la carte","Photo modifiable. Les 10 emplacements de justificatifs sont à usage unique. JPEG, PNG ou WebP, 10 Mo maximum avant compression.","Actualiser la carte"],
en:["Holder photo","Supporting image","Show","Hide","Save","Image missing or unavailable.","Action denied. Check the file, availability and permissions.","Saved","Renew appointment","New UTC end date, up to one additional year","I confirm this extension.","Print card","The photo can be changed. The 10 supporting image slots are write-once. JPEG, PNG or WebP, up to 10 MB before compression.","Refresh card"],
es:["Foto del titular","Justificante","Mostrar","Ocultar","Guardar","Imagen ausente o no disponible.","Acción denegada. Compruebe el archivo, la disponibilidad y los permisos.","Guardado","Renovar mandato","Nueva fecha de fin UTC, hasta un año adicional","Confirmo esta prórroga.","Imprimir tarjeta","La foto se puede cambiar. Los 10 espacios de justificantes son de un solo uso. JPEG, PNG o WebP, hasta 10 MB antes de comprimir.","Actualizar tarjeta"]
};
const button="min-h-11 rounded-xl bg-[#07366d] px-4 py-2 font-semibold text-white disabled:opacity-50";
export function Print({locale}:{locale:Locale}){return <button className={button} onClick={()=>window.print()}>{words[locale][11]}</button>}
export function Renewal({locale,badge,current}:{locale:Locale;badge:string;current:string}){
 const t=words[locale],[result,action,pending]=useActionState(renew.bind(null,locale),"");
 return <form action={action} className="grid grid-cols-1 gap-3 rounded-2xl border bg-white p-5">
 <h2 className="text-xl font-bold">{t[8]}</h2>
 <input type="hidden" name="badge" value={badge}/><input type="hidden" name="current" value={current}/>
 <label>{t[9]}<input type="date" name="end" required className="block min-h-11 w-full min-w-0 rounded-lg border p-2"/></label>
 <label><input name="confirm" value="yes" required type="checkbox"/> {t[10]}</label>
 <button className={button} disabled={pending}>{t[8]}</button>{result&&<p role="status">{result==="ok"?t[7]:t[6]}</p>}</form>
}
async function encode(file:File,photo:boolean){
 if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>10000000||!file.size)throw Error();
 const bitmap=await createImageBitmap(file);
 try{
  if(bitmap.width*bitmap.height>32000000)throw Error();
  const canvas=document.createElement("canvas");
  for(const size of photo?[480,360,240]:[1600,1280,1024]){
   const ratio=Math.min(1,size/Math.max(bitmap.width,bitmap.height));
   canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
   canvas.getContext("2d")!.drawImage(bitmap,0,0,canvas.width,canvas.height);
   const url=canvas.toDataURL("image/webp",.82);
   if(url.startsWith("data:image/webp;base64,")&&url.length-23<=(photo?85332:320000))return url.split(",")[1];
  }
  throw Error();
 }finally{bitmap.close()}
}
export function Evidence({locale,badge,own}:{locale:Locale;badge:string;own:boolean}){
 const t=words[locale],[slot,setSlot]=useState(own?0:1),[image,setImage]=useState(""),[msg,setMsg]=useState(""),[busy,setBusy]=useState(false);
 async function run(file?:File){
  setBusy(true);setImage("");setMsg("");
  try{
   const result=await attachment(badge,slot,file?await encode(file,slot===0):null);
   if(result==="ok")setMsg(t[7]);else if(result)setImage(result);else setMsg(file?t[6]:t[5]);
  }catch{setMsg(t[6])}finally{setBusy(false)}
 }
 return <section className="space-y-3 rounded-2xl border bg-white p-5">
 <div className="flex flex-wrap gap-3"><select className="min-h-11 max-w-full rounded-lg border px-2" aria-label={t[1]} value={slot} disabled={busy} onChange={e=>{setSlot(Number(e.target.value));setImage("");setMsg("")}}>
 {Array.from({length:11},(_,i)=><option key={i} value={i}>{i?t[1]+" "+i:t[0]}</option>)}</select>
 <button disabled={busy} className={button} onClick={()=>image?setImage(""):run()}>{image?t[3]:t[2]}</button></div>
 {own&&<form key={slot} className="grid grid-cols-1 gap-3" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget).get("file");if(f instanceof File)void run(f)}}>
 <label>{t[12]}<input required type="file" name="file" className="block w-full min-w-0 py-2" accept="image/jpeg,image/png,image/webp" disabled={busy}/></label>
 <button disabled={busy} className={button}>{t[4]}</button></form>}
 <p role="status">{busy?"…":msg}</p>{msg===t[7]&&slot===0&&<button className="underline" onClick={()=>location.reload()}>{t[13]}</button>}
 {image&&<Image width={1280} height={1280} unoptimized src={image} alt={slot?t[1]:t[0]} className="h-auto max-h-[75vh] w-full object-contain"/>}</section>
}

export function CardControl({locale,badge,ticket}:{locale:Locale;badge:string;ticket:string|null}){
 const [status,action,pending]=useActionState(changeCard.bind(null,locale),"");
 const t={
 fr:["Émettre une carte","Révoquer la carte","Motif de révocation","Je confirme cette opération. Elle ne modifie pas le mandat.","Action refusée. Actualisez la fiche."],
 en:["Issue a card","Revoke card","Reason for revocation","I confirm this action. The appointment will not change.","Action denied. Refresh the record."],
 es:["Emitir tarjeta","Revocar tarjeta","Motivo de revocación","Confirmo la operación. El mandato no cambiará.","Acción denegada. Actualice la ficha."]}[locale];
 return <details className="rounded-xl border bg-white p-4"><summary className="cursor-pointer font-semibold">{ticket?t[1]:t[0]}</summary>
 <form action={action} className="mt-3 grid gap-3">
 <input type="hidden" name="badge" value={badge}/><input type="hidden" name="op" value={ticket?"revoke":"issue"}/>
 {ticket&&<><input type="hidden" name="ticket" value={ticket}/><label>{t[2]}<input name="reason" className="mt-1 block w-full rounded-lg border p-2" required minLength={5} maxLength={300}/></label></>}
 <label><input type="checkbox" name="confirm" value="yes" required/> {t[3]}</label>
 <button disabled={pending} className={button}>{ticket?t[1]:t[0]}</button>
 {status==="error"&&<p role="alert">{t[4]}</p>}</form></details>
}

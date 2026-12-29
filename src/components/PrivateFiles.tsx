"use client";
import {useState} from "react";
import type {Locale} from "@/lib/portal/access";
import {createClient} from "@/lib/supabase/client";
import {IMAGE_MAX,allowedType,matches,nextSlot,mediaBucket} from "@/lib/portal/media";
const words={
 fr:["Pièces jointes privées","10 images JPEG, PNG ou WebP de 10 Mo maximum avant compression et 4 vidéos MP4 ou WebM de 4 Mo maximum chacune.","Préparation locale uniquement. Aucun envoi. Quitter cette page efface la sélection.","Retirer","Envoyer en privé","Refusés ou en erreur","Fichiers enregistrés","Préparation…","Les fichiers sont privés et distincts de la soumission du formulaire."],
 en:["Private attachments","Up to 10 JPEG, PNG or WebP images of 10 MB each before compression and 4 MP4 or WebM videos up to 4 MB each.","Local preparation only. Nothing is sent. Leaving this page clears the selection.","Remove","Upload privately","Rejected or failed","Saved files","Preparing…","Files are private and separate from form submission."],
 es:["Archivos privados","Hasta 10 imágenes JPEG, PNG o WebP de 10 MB antes de comprimir y 4 vídeos MP4 o WebM de hasta 4 MB cada uno.","Solo preparación local. No se envían archivos. Al salir se borra la selección.","Quitar","Subir en privado","Rechazados o con error","Archivos guardados","Preparando…","Los archivos son privados e independientes del envío del formulario."]
};
type Item={name:string;kind:"image"|"video";blob:Blob};
async function shrink(file:File){
 const bitmap=await createImageBitmap(file);
 try{
  if(bitmap.width*bitmap.height>40000000)throw Error();
  const canvas=document.createElement("canvas");
  for(const width of [1600,1280,960,720]){
   const ratio=Math.min(1,width/Math.max(bitmap.width,bitmap.height));
   canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
   canvas.getContext("2d")!.drawImage(bitmap,0,0,canvas.width,canvas.height);
   const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/webp",.78));
   if(blob&&blob.size<=IMAGE_MAX&&blob.type==="image/webp")return blob;
  }
  throw Error();
 }finally{bitmap.close()}
}
export default function PrivateFiles({locale,folder,refresh}:{locale:Locale;folder:string;refresh?:()=>Promise<void>}){
 const t=words[locale];
 const enabled=!!refresh&&/^[a-f0-9-]{36}$/.test(folder)&&process.env.NEXT_PUBLIC_SUPABASE_URL==="https://qudimkxtwsckbggugvrn.supabase.co";
 const [items,set]=useState<Item[]>([]),[busy,wait]=useState(false),[errors,fail]=useState(0),[saved,done]=useState(0);
 async function select(files:File[]){
  wait(true);done(0);const next=[...items];let bad=Math.max(0,files.length-14);
  try{for(const file of files.slice(0,14)){
   try{
    const kind=allowedType(file.type,file.size);
    if(!kind||next.filter(x=>x.kind===kind).length>=(kind==="image"?10:4)||!matches(new Uint8Array(await file.slice(0,16).arrayBuffer()),file.type))throw Error();
    const blob=kind==="image"?await shrink(file):file;
    next.push({kind,blob,name:file.name});
   }catch{bad++}
  }}finally{set(next);fail(bad);wait(false)}
 }
 async function upload(){
  if(!enabled||busy||!items.length)return;
  wait(true);const kept=[...items];
  try{
   const db=createClient(),{data:{user}}=await db.auth.getUser();
   if(!user)throw Error();
   const dir=folder,store=db.storage.from(mediaBucket);
   const result=await store.list(dir,{limit:15});if(result.error)throw Error();
   const taken=result.data.map(f=>f.name);
   for(const x of items){
    const slot=nextSlot(x.kind,taken);if(!slot)continue;
    const result=await store.upload(dir+"/"+slot,x.blob,{contentType:x.blob.type,cacheControl:"0",upsert:false});
    if(!result.error){taken.push(slot);kept.splice(kept.indexOf(x),1)}
   }
  }catch{}finally{await refresh?.();done(items.length-kept.length);fail(kept.length);set(kept);wait(false)}
 }
 return <details className="my-4 min-w-0 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-900">
 <summary className="cursor-pointer font-bold text-blue-900">{t[0]} · {items.length}/14</summary>
 <p className="mt-3">{t[1]}</p><p className="my-2 text-slate-600">{enabled?t[8]:t[2]}</p>
 <input aria-label={t[0]} className="w-full min-w-0 py-3" type="file" multiple disabled={busy} accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value="";void select(files)}}/>
 {items.map((x,i)=><div key={i} className="flex flex-wrap justify-between gap-2 border-t py-2"><span className="break-all">{x.name} · {Math.ceil(x.blob.size/1000)} kB</span><button type="button" disabled={busy} className="underline" onClick={()=>set(items.filter((_,j)=>i!==j))}>{t[3]}</button></div>)}
 <p role="status">{busy?t[7]:[errors?t[5]+" · "+errors:"",saved?t[6]+" · "+saved:""].filter(Boolean).join(" / ")}</p>
 {enabled&&<button disabled={!items.length||busy} type="button" className="mt-2 rounded-lg bg-blue-900 p-3 text-white disabled:opacity-50" onClick={upload}>{t[4]}</button>}
 </details>
}

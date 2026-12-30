"use client";
import {useRef,useState} from "react";
import type {Locale} from "@/lib/portal/access";
export default function AlbumInput({l}:{l:Locale}){
 const [status,set]=useState(""),target=useRef<HTMLInputElement>(null);
 const [working,invalid]=({fr:["Compression…","Sélection refusée. Vérifiez les fichiers."],es:["Comprimiendo…","Revisa los archivos."],en:["Compressing…","Check the selected files."]})[l];
 return <label>Photos · 1–10 · JPEG / PNG / WebP · 10 MB max.
 <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="block w-full" onChange={async e=>{
  const el=e.currentTarget,files=Array.from(el.files??[]);
  if(!target.current)return;
  const transfer=new DataTransfer();
  target.current.value="";
  el.setCustomValidity(working);el.setAttribute("aria-busy","true");set(working);
  const submit=el.form?.querySelector<HTMLButtonElement>('button[value="submit"]');
  if(submit)submit.disabled=true;
  el.disabled=true;
  try{
   if(files.length>10)throw Error();
   for(const file of files){
    if(file.size>10000000||!["image/jpeg","image/webp","image/png"].includes(file.type))throw Error();
    const img=await createImageBitmap(file);
    try{
     if(img.width*img.height>40000000)throw Error();
     let blob:Blob|null=null;
     for(const max of [1200,960,720,480]){
      const ratio=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement("canvas");
      c.width=Math.max(1,Math.round(img.width*ratio));c.height=Math.max(1,Math.round(img.height*ratio));
      c.getContext("2d")!.drawImage(img,0,0,c.width,c.height);
      blob=await new Promise<Blob|null>(done=>c.toBlob(done,"image/webp",.78));
      if(blob&&blob.size<=85000)break;
     }
     if(!blob||blob.type!=="image/webp"||blob.size>85000)throw Error();
     transfer.items.add(new File([blob],"photo.webp",{type:"image/webp"}));
    }finally{img.close()}
   }
   target.current.files=transfer.files;el.setCustomValidity("");set(files.length+" / 10");
  }catch{el.value="";set(invalid);el.setCustomValidity(invalid)}
  finally{el.disabled=false;el.removeAttribute("aria-busy");if(submit)submit.disabled=false}
 }}/>
 <input type="file" name="photos" multiple hidden ref={target}/><span role="status">{status}</span>
 </label>
}

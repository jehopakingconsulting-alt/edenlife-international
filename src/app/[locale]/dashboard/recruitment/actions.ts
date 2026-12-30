"use server";
import {identityPreview} from "@/lib/portal/dc08m";
import {getPortalContext} from "@/lib/portal/server";
import {localeOf} from "@/lib/portal/access";
import {redirect,notFound} from "next/navigation";
export async function processCase(lang:string,f:FormData){
 if(!identityPreview())notFound();
 const l=localeOf(lang),ctx=await getPortalContext();
 if(ctx.state!=="allowed")notFound();
 const path="/"+l+"/dashboard/recruitment";
 const p:Record<string,string>={};
 for(const k of ["country","unit","id","stage","reason","motivation","privacy","report","read"]){
  const v=f.get(k);if(typeof v==="string")p[k]=v;
 }
 const op=String(f.get("op"));
 if(op==="submit"){
  [p.area,p.job]=String(f.get("position")).split(":");
  for(const k of ["cv","proof"]){
   const file=f.get(k);
   if(k==="proof"&&(!(file instanceof File)||!file.size))continue;
   if(!(file instanceof File)||file.size>350000||file.type!=="application/pdf")redirect(path+"?result=pdf");
   p[k]=Buffer.from(await file.arrayBuffer()).toString("base64");
  }
 }
 if(op==="interview")p.date=String(f.get("date"))+"Z";
 const {error}=await ctx.supabase.rpc("dc09b_people",{op,p});
 redirect(path+"?result="+(error?"error":"ok"));
}

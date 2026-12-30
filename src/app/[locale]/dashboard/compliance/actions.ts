"use server";
import {identityPreview} from "@/lib/portal/dc08m";
import {getPortalContext} from "@/lib/portal/server";
import {localeOf} from "@/lib/portal/access";
import {uuid} from "@/lib/portal/dc08d-model";
import {notFound,redirect} from "next/navigation";

export async function registerAction(lang:string,f:FormData){
 if(!identityPreview())notFound();
 const ctx=await getPortalContext();
 if(ctx.state!=="allowed")notFound();
 const op=String(f.get("op")),id=f.get("id");
 if(!["create","save","submit","recall","recuse","approve","revise","return"].includes(op)||(op!=="create"&&!uuid(id)))notFound();
 const path="/"+localeOf(lang)+"/dashboard/compliance";
 const p=Object.fromEntries(["id","category","title","body","due","evidence","note","reviewer","impartial","revision"].filter(k=>f.has(k)).map(k=>[k,String(f.get(k))]));
 const {data,error}=await ctx.supabase.rpc("dc09d_register",{op,p});
 if(error||!uuid(data))redirect(path+"?error=1"+(uuid(id)?"&id="+id:""));
 redirect(path+(op==="recuse"?"":"?id="+data));
}

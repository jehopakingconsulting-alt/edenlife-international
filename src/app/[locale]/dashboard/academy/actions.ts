"use server";
import {getPortalContext} from "@/lib/portal/server";
import {identityPreview} from "@/lib/portal/dc08m";
import {localeOf} from "@/lib/portal/access";
import {uuid} from "@/lib/portal/dc08d-model";
import {notFound,redirect} from "next/navigation";
export async function assess(lang:string,ref:string,f:FormData){
 if(!identityPreview()||!uuid(ref))notFound();
 const ctx=await getPortalContext();
 if(ctx.state!=="allowed")notFound();
 const answers=Object.fromEntries(["privacy","report","scope","task"].map(k=>[k,String(f.get(k)||"").slice(0,24)]));
 const {error}=await ctx.supabase.rpc("dc09c_academy",{p_ref:ref,answers});
 redirect("/"+localeOf(lang)+"/dashboard/academy?ref="+ref+(error?"&error=1":""));
}

"use server";
import {getPortalContext} from "@/lib/portal/server";
import {identityPreview} from "@/lib/portal/dc08m";
import {parseDecision} from "@/lib/portal/dc08p";
import {localeOf} from "@/lib/portal/access";
import {uuid} from "@/lib/portal/dc08d-model";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
export async function decide(language:string,form:FormData){
 const locale=localeOf(language),root="/"+locale+"/dashboard/",target=root+"decisions";
 const args=parseDecision(form);
 if(!identityPreview()||!args)redirect(target+"?error=1");
 const ctx=await getPortalContext();
 if(ctx.state!=="allowed")redirect(target+"?error=1");
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.sub!==ctx.userId||claims.data.claims.aal!=="aal2")redirect(target+"?error=1");
 const r=await ctx.supabase.rpc("dc08p_act",args);
 if(r.error||!uuid(r.data))redirect(target+"?error=1");
 revalidatePath(target);revalidatePath(root+"command");
 redirect(target+"?saved=1"+(["cancel","close"].includes(args.p_op)?"&archive=1":""));
}

"use server";
import {getPortalContext} from "@/lib/portal/server";
import {identityPreview} from "@/lib/portal/dc08m";
import {input} from "@/lib/portal/dc08o";
import {localeOf} from "@/lib/portal/access";
import {uuid} from "@/lib/portal/dc08d-model";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
export async function write(language:string,form:FormData){
 const locale=localeOf(language),root="/"+locale+"/dashboard/office",payload=input(form,locale);
 if(!identityPreview()||!payload)redirect(root+"?error=1");
 const ctx=await getPortalContext();
 if(ctx.state!=="allowed")redirect(root+"?error=1");
 const check=await ctx.supabase.auth.getClaims();
 if(check.error||check.data?.claims.sub!==ctx.userId||check.data.claims.aal!=="aal2")redirect(root+"?error=1");
 const result=await ctx.supabase.rpc("dc08o_write",payload);
 if(result.error||!uuid(result.data))redirect(root+"?error=1"+(payload.p_doc?"&doc="+payload.p_doc:""));
 revalidatePath(root);
 redirect(root+"?doc="+result.data+"&saved=1");
}

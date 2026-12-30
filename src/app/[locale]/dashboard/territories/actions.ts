"use server";
import {redirect} from "next/navigation";
import {getPortalContext} from "@/lib/portal/server";
import {identityPreview} from "@/lib/portal/dc08m";
import {localeOf} from "@/lib/portal/access";
import {uuid} from "@/lib/portal/dc08d-model";

export async function createArea(language:string,form:FormData){
 const root="/"+localeOf(language)+"/dashboard/territories";
 const country=form.get("country"),parent=form.get("parent");
 if(!identityPreview()||!uuid(country)||(parent!==""&&!uuid(parent))||form.get("confirmed")!=="yes")redirect(root+"?result=invalid");
 const ctx=await getPortalContext();
 if(ctx.state!=="allowed")redirect(root);
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.sub!==ctx.userId||claims.data.claims.aal!=="aal2")redirect(root);
 const {data,error}=await ctx.supabase.rpc("dc08y_create",{p_country:country,p_parent:parent||null,p_kind:form.get("kind"),p_code:form.get("code"),p_name:form.get("name")});
 const result=error?(error.code==="23505"?"duplicate":"invalid"):uuid(data)?"ok":"invalid";
 redirect(root+"?country="+country+"&result="+result+(result==="ok"?"&unit="+data:""));
}

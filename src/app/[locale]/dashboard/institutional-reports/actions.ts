"use server";
import {redirect} from "next/navigation";
import {getPortalContext} from "@/lib/portal/server";
import {localeOf} from "@/lib/portal/access";
import {uuid,validMonth} from "@/lib/portal/dc08d-model";
export async function institutionalAction(localeInput:string,form:FormData){
 const locale=localeOf(localeInput),base="/"+locale+"/dashboard/institutional-reports",ctx=await getPortalContext();
 if(ctx.state!=="allowed")redirect(base);
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.aal!=="aal2"||claims.data?.claims.sub!==ctx.userId)redirect(base+"?result=denied");
 const op=String(form.get("operation")??""),id=form.get("id"),month=form.get("month"),title=String(form.get("title")??"").trim(),body=String(form.get("body")??"").trim(),reason=String(form.get("reason")??"").trim();
 const search=new URLSearchParams();if(validMonth(month))search.set("month",month);
 let ok=false;
 if(op==="create"&&uuid(id)&&validMonth(month)&&title.length>0&&title.length<=160&&body.length>0&&body.length<=12000){
  const r=await ctx.supabase.rpc("dc08f_create",{p_appointment:id,p_period:month+"-01",p_title:title,p_body:body});ok=!r.error;
  if(ok&&uuid(r.data))search.set("report",r.data);
 }else if(uuid(id)&&["revise","submit","receive","return","approve","reject"].includes(op)){
  const version=Number(form.get("version"));
  if(Number.isSafeInteger(version)&&version>=0&&reason.length<=1000&&(op!=="revise"||(title.length>0&&title.length<=160&&body.length>0&&body.length<=12000))){
   const r=await ctx.supabase.rpc("dc08f_action",{p_id:id,p_version:version,p_action:op,p_title:op==="revise"?title:null,p_body:op==="revise"?body:null,p_reason:["return","reject"].includes(op)?reason:null});ok=!r.error;
  }
  search.set("report",id);
 }
 search.set("result",ok?"ok":"denied");redirect(base+"?"+search.toString());
}

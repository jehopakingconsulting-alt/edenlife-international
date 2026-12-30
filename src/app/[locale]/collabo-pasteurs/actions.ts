"use server";
import {redirect} from "next/navigation";
import {localeOf} from "@/lib/portal/access";
import {getPortalContext} from "@/lib/portal/server";
import {uuid} from "@/lib/portal/dc08d-model";
export async function pastorAction(localeInput:string,form:FormData){
 const locale=localeOf(localeInput),base="/"+locale+"/collabo-pasteurs";
 const ctx=await getPortalContext();
 if(ctx.state!=="allowed")redirect(base+"?result=denied");
 const op=String(form.get("operation")??"");
 let error=true;
 if(op==="apply"){
  const unit=form.get("unit"),church=String(form.get("church")??"").trim();
  if(uuid(unit)&&church.length>0&&church.length<=180&&form.get("consent")==="yes"){
   const r=await ctx.supabase.rpc("dc08x_pastor_apply",{p_residence:String(form.get("country")??""),p_unit:unit,p_church:church,p_consent:true});error=!!r.error;
  }
 }else if(op==="withdraw"){
  const id=form.get("id"),version=Number(form.get("version"));
  if(uuid(id)&&Number.isSafeInteger(version)&&version>=0){
   const r=await ctx.supabase.rpc("dc08e_pastor_action",{p_id:id,p_version:version,p_action:"withdraw",p_reason:null});error=!!r.error;
  }
 }
 redirect(base+"?result="+(error?"denied":"ok"));
}

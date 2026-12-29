"use server";
import {redirect} from "next/navigation";
import {getPortalContext} from "@/lib/portal/server";
import {localeOf} from "@/lib/portal/access";
import {uuid,validMonth} from "@/lib/portal/dc08d-model";
export async function territorialAction(localeInput:string,form:FormData){
 const locale=localeOf(localeInput),base="/"+locale+"/dashboard/territorial-reports",ctx=await getPortalContext();
 if(ctx.state!=="allowed")redirect(base);
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.sub!==ctx.userId||claims.data.claims.aal!=="aal2")redirect(base+"?result=denied");
 const op=String(form.get("operation")??""),month=form.get("month"),id=form.get("id"),title=String(form.get("title")??"").trim(),body=String(form.get("body")??"").trim(),reason=String(form.get("reason")??"").trim();
 let ok=false;
 if(op==="activate"){
  const code=String(form.get("code")??"").trim();if(/^[a-f0-9]{64}$/.test(code)){const r=await ctx.supabase.rpc("dc08_activate_invite",{p_code:code});ok=!r.error;}
 }else if(op==="create"&&validMonth(month)&&title.length>0&&title.length<=160&&body.length>0&&body.length<=20000){
  const [kind,source]=String(form.get("source")??"").split(":"),parent=form.get("parent"),classification=String(form.get("classification")??"internal");
  if(["mandate","ambassador"].includes(kind)&&uuid(source)&&(!parent||uuid(parent))&&["internal","restricted"].includes(classification)){
   const r=await ctx.supabase.rpc("dc08c_create_report",{p_mandate:kind==="mandate"?source:null,p_ambassador_assignment:kind==="ambassador"?source:null,p_period:month+"-01",p_title:title,p_body:body,p_classification:classification,p_parent:parent||null});ok=!r.error;
  }
 }else if(uuid(id)&&["revise","submit","review","approve","transmit","acknowledge","request_addendum","reject"].includes(op)){
  const v=Number(form.get("version"));if(Number.isSafeInteger(v)&&v>=0&&reason.length<=1000&&(op!=="revise"||(title.length>0&&title.length<=160&&body.length>0&&body.length<=20000))){
   const r=await ctx.supabase.rpc("dc08c_report_action",{p_report:id,p_expected_version:v,p_action:op,p_title:op==="revise"?title:null,p_body:op==="revise"?body:null,p_reason:["request_addendum","reject"].includes(op)?reason:null});ok=!r.error;
  }
 }
 const q=new URLSearchParams({result:ok?"ok":"denied"});if(validMonth(month))q.set("month",month);redirect(base+"?"+q.toString());
}

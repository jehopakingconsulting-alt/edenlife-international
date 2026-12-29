"use server";
import { redirect } from "next/navigation";
import { getPortalContext } from "./server";
import { localeOf,portalPath } from "./access";
import { uuid,reportActions,transitionInput,accessRequestInput } from "./dc07";

async function context(localeInput:string){
 const locale=localeOf(localeInput),ctx=await getPortalContext();
 if(ctx.state!=="allowed")redirect("/"+locale+"/dashboard");
 return {ctx,destination:portalPath(locale,ctx.role)};
}
export async function registerActivity(locale:string,form:FormData){
 const {ctx,destination}=await context(locale);
 const id=form.get("id"),kind=form.get("kind");
 let ok=false;
 if(ctx.role==="member"&&uuid(id)){
  try{
   if(kind==="event"){const {error}=await ctx.supabase.from("event_registrations").insert({event_id:id,user_id:ctx.userId});ok=!error;}
   if(kind==="course"){const {error}=await ctx.supabase.from("enrollments").insert({course_id:id,user_id:ctx.userId});ok=!error;}
  }catch{/* fail closed */}
 }
 redirect(destination+"?activity="+(ok?"saved":"error"));
}
export async function transitionReport(locale:string,form:FormData){
 const {ctx,destination}=await context(locale);
 const input=transitionInput(form);let ok=false;
 if(input){
  try{
   const {data:r,error}=await ctx.supabase.from("mission_reports").select("id,author_id,status,workflow_version").eq("id",input.id).maybeSingle();
   if(!error&&r&&r.status===input.expected&&r.workflow_version===input.version&&reportActions(ctx.role,r.status,r.author_id===ctx.userId).includes(input.next)){
    const {data,error}=await ctx.supabase.rpc("dc07d_transition_report",{p_report_id:input.id,p_expected:input.expected,p_next:input.next,p_version:input.version,p_reason:input.reason,p_title:input.title,p_body:input.body});ok=!error&&data===input.id;
   }
  }catch{/* fail closed */}
 }
 redirect(destination+"?workflow="+(ok?"saved":"error"));
}
export async function requestAccessReview(locale:string,form:FormData){
 const {ctx,destination}=await context(locale);const input=accessRequestInput(form);let ok=false;
 if(ctx.role==="administrator"&&input){
  try{const {data,error}=await ctx.supabase.rpc("dc07_request_access",{p_project_id:input.project,p_target_id:input.target,p_role:input.role,p_reason:input.reason});ok=!error&&uuid(data);}catch{/* fail closed */}
 }
 redirect(destination+"?governance="+(ok?"saved":"error"));
}
export async function decideAccessReview(locale:string,form:FormData){
 const {ctx,destination}=await context(locale);const id=form.get("id"),decision=form.get("decision");let ok=false;
 if(ctx.role==="executive_management"&&uuid(id)&&(decision==="approved"||decision==="rejected")){
  try{const {data,error}=await ctx.supabase.rpc("dc07_decide_access",{p_request_id:id,p_decision:decision});ok=!error&&data===id;}catch{/* fail closed */}
 }
 redirect(destination+"?governance="+(ok?"saved":"error"));
}

"use server";
import { redirect } from "next/navigation";
import { localeOf, portalPath } from "./access";
import { getPortalContext } from "./server";
import { draftInput,profileInput } from "./validation";

export async function saveProfile(localeInput: string, form: FormData) {
  const locale=localeOf(localeInput),ctx=await getPortalContext();
  if(ctx.state!=="allowed")redirect("/"+locale+"/dashboard");
  const destination=portalPath(locale,ctx.role);
  const values=profileInput(form);
  if(!values)redirect(destination+"?profile=error");
  let success=false;
  try{
    const {data,error}=await ctx.supabase.from("profiles").update(values).eq("id",ctx.userId).select("id").maybeSingle();
    success=!error&&data?.id===ctx.userId;
  }catch{/* fail closed */}
  redirect(destination+"?profile="+(success?"saved":"error"));
}

export async function saveReportDraft(localeInput: string, form: FormData) {
  const locale=localeOf(localeInput),ctx=await getPortalContext();
  if(ctx.state!=="allowed")redirect("/"+locale+"/dashboard");
  const destination=portalPath(locale,ctx.role);
  if(ctx.role!=="ambassador")redirect(destination);
  const values=draftInput(form);
  if(!values)redirect(destination+"?draft=error");
  let success=false;
  try{
    const {data:assignment,error:assignmentError}=await ctx.supabase.from("project_assignments").select("project_id").eq("user_id",ctx.userId).eq("project_id",values.project_id).maybeSingle();
    if(!assignmentError&&assignment){
      const {data,error}=await ctx.supabase.from("mission_reports").insert({...values,author_id:ctx.userId}).select("id").maybeSingle();
      success=!error&&Boolean(data?.id);
    }
  }catch{/* fail closed */}
  redirect(destination+"?draft="+(success?"saved":"error"));
}

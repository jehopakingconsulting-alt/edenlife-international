"use server";
import {redirect} from "next/navigation";
import {localeOf} from "@/lib/portal/access";
import {getPortalContext} from "@/lib/portal/server";
import {uuid} from "@/lib/portal/dc08d-model";
export async function governanceAction(localeInput:string,form:FormData){
 const locale=localeOf(localeInput),base="/"+locale+"/dashboard/governance",ctx=await getPortalContext();
 if(ctx.state!=="allowed")redirect(base);
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.aal!=="aal2"||claims.data?.claims.sub!==ctx.userId)redirect(base+"?result=denied");
 const op=String(form.get("operation")??"");
 let error=true;
 if(op==="accept"){
  const token=String(form.get("code")??"").trim();
  if(/^[a-f0-9]{64}$/.test(token)){const r=await ctx.supabase.rpc("dc08e_accept",{p_code:token});error=!!r.error;}
 }else if(op==="revoke"){
  const id=form.get("id"),reason=String(form.get("reason")??"").trim();
  if(uuid(id)&&reason.length>0&&reason.length<=500){const r=await ctx.supabase.rpc("dc08e_revoke",{p_id:id,p_reason:reason});error=!!r.error;}
 }else if(["review","approve","reject","suspend"].includes(op)){
  const id=form.get("id"),version=Number(form.get("version")),reason=String(form.get("reason")??"").trim();
  if(uuid(id)&&Number.isSafeInteger(version)&&version>=0&&reason.length<=500){
   const r=await ctx.supabase.rpc("dc08e_pastor_action",{p_id:id,p_version:version,p_action:op,p_reason:reason||null});error=!!r.error;
  }
 }
 const query=new URLSearchParams({result:error?"denied":"ok"});
 for(const key of ["country","unit"]){const value=form.get(key);if(uuid(value))query.set(key,value);}
 for(const key of ["month","page"]){const value=String(form.get(key)??"");if((key==="month"&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(value))||(key==="page"&&/^\d{1,4}$/.test(value)))query.set(key,value);}
 redirect(base+"?"+query.toString());
}
export async function nominateAction(_localeInput:string,_previous:{status:string;code?:string},form:FormData):Promise<{status:string;code?:string}>{
 const ctx=await getPortalContext();
 if(ctx.state!=="allowed")return {status:"denied"};
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.aal!=="aal2"||claims.data?.claims.sub!==ctx.userId)return {status:"denied"};
 const position=String(form.get("position")??"").split(":");
 const [scope,code]=position;
 const country=String(form.get("country")??""),unit=String(form.get("unit")??""),user=form.get("user"),end=String(form.get("end")??"");
 if(position.length!==2||!["international","national","independent","commission"].includes(scope)||!/^[A-Z0-9]{2,8}$/.test(code)||!uuid(user)||!/^20\d{2}-\d{2}-\d{2}$/.test(end)||!Number.isFinite(Date.parse(end+"T23:59:59Z")))return {status:"denied"};
 if((scope!=="international"&&!uuid(country))||(scope==="commission"&&!uuid(unit)))return {status:"denied"};
 const r=await ctx.supabase.rpc("dc08e_nominate",{p_scope:scope,p_code:code,p_country:scope==="international"?null:country,p_unit:scope==="commission"?unit:null,p_user:user,p_start:new Date().toISOString(),p_end:end+"T23:59:59Z"});
 const token=r.data?.[0]?.access_code;
 if(r.error||typeof token!=="string"||! /^[a-f0-9]{64}$/.test(token))return {status:"denied"};
 return {status:"ok",code:token};
}

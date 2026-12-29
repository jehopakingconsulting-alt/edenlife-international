"use server";
import { redirect } from "next/navigation";
import { getPortalContext } from "@/lib/portal/server";
import { localeOf } from "@/lib/portal/access";
import { validMonth,uuid,positions } from "@/lib/portal/dc08d-model";

export async function checkpointAction(localeInput:string,form:FormData) {
  const locale=localeOf(localeInput), base="/"+locale+"/dashboard/checkpoint";
  const val=(key:string)=>String(form.get(key)??"").trim();
  const month=val("month"), target=uuid(val("country"))?val("country"):null, unit=uuid(val("unit"))?val("unit"):null, id=val("id");
  const ret=base+(validMonth(month)?"?month="+encodeURIComponent(month)+"&":"?");
  const ctx=await getPortalContext();
  if(ctx.state!=="allowed") redirect(base);
  const gate=await ctx.supabase.rpc("dc08d_context");
  if(gate.error||gate.data?.allowed!==true) redirect(ret+"result=denied");
  const action=val("operation");
  let rpc:{name:string;args:Record<string,unknown>}|null=null;
  if(action==="read"&&uuid(id)) rpc={name:"dc08d_mark_read",args:{p_notification:id}};
  if(action==="respond"&&uuid(id)&&["acknowledged","accepted","declined","done"].includes(val("response"))) rpc={name:"dc08d_respond",args:{p_id:id,p_response:val("response")}};
  if(["publish","withdraw"].includes(action)&&uuid(id)) rpc={name:"dc08d_announcement_action",args:{p_id:id,p_action:action}};
  if(["generate","refresh","consolidate"].includes(action)&&validMonth(month)){
    if((action==="generate"||action==="refresh")&&target)rpc={name:action==="generate"?"dc08d_generate":"dc08d_refresh_notifications",args:{p_country:target,p_period:month+"-01"}};
    if(action==="consolidate"&&(!val("country")||target)&&(!val("unit")||unit))rpc={name:"dc08d_consolidate",args:{p_country:target,p_unit:unit,p_period:month+"-01"}};
  }
  if(action==="create"&&(!val("country")||target)&&(!val("unit")||unit)&&["announcement","invitation","action"].includes(val("kind"))&&["normal","urgent"].includes(val("urgency"))&&(!val("position")||positions.includes(val("position")))){
    const title=val("title"),body=val("body"),end=val("expires");
    if(title.length>0&&title.length<=160&&body.length>0&&body.length<=12000&&/^20\d\d-\d\d-\d\d$/.test(end)&&Number.isFinite(Date.parse(end+"T23:59:59Z"))){
      rpc={name:"dc08d_create_announcement",args:{p_country:target,p_unit:unit,p_position:val("position")||null,p_kind:val("kind"),p_urgency:val("urgency"),p_title:title,p_body:body,p_start:new Date().toISOString(),p_expire:end+"T23:59:59Z"}};
    }
  }
  if(!rpc) redirect(ret+"result=invalid");
  const result=await ctx.supabase.rpc(rpc.name,rpc.args);
  redirect(ret+"result="+(result.error?"denied":"ok"));
}

"use server";
import {getPortalContext} from "@/lib/portal/server";
import {uuid} from "@/lib/portal/dc08d-model";
import {revalidatePath} from "next/cache";
import {localeOf} from "@/lib/portal/access";
export type Result={status:string;token?:string;expires?:string};
export async function manage(locale:string,_prev:Result,data:FormData):Promise<Result>{
 const denied={status:"denied"};
 const ctx=await getPortalContext();
 if(ctx.state!=="allowed"||!["executive_management","coordinator","administrator"].includes(ctx.role))return denied;
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.sub!==ctx.userId||claims.data.claims.aal!=="aal2")return denied;
 const id=data.get("id"),op=data.get("operation"),user=data.get("user");
 const reason=String(data.get("reason")??"").trim();
 if(!uuid(id))return denied;
 const path="/"+localeOf(locale)+"/dashboard/pilotage";
 if(op==="issue"&&uuid(user)&&user!==ctx.userId){
  const r=await ctx.supabase.rpc("dc08_issue_invite",{p_slot:id,p_recipient:user});
  const row=r.data?.[0];
  if(r.error||!row||!(/^[0-9a-f]{64}$/.test(row.access_code)))return denied;
  revalidatePath(path);
  return {status:"ok",token:row.access_code,expires:row.expires_at};
 }
 if((op!=="invite"&&op!=="mandate")||!reason||reason.length>500)return denied;
 const r=await ctx.supabase.rpc(op==="invite"?"dc08_revoke_invite":"dc08_revoke_mandate",{p_id:id,p_reason:reason});
 if(r.error)return denied;
 revalidatePath(path);
 return {status:"ok"};
}

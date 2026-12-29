"use server";
import {identityPreview} from "@/lib/portal/dc08m";
import {getPortalContext} from "@/lib/portal/server";
import {uuid} from "@/lib/portal/dc08d-model";
import {localeOf} from "@/lib/portal/access";
import {revalidatePath} from "next/cache";

async function verified(){
 if(!identityPreview()) return null;
 const ctx=await getPortalContext();
 if(ctx.state!=="allowed")return null;
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.sub!==ctx.userId||claims.data.claims.aal!=="aal2")return null;
 return ctx;
}
export async function acknowledge(locale:string,_state:string,form:FormData){
 const ctx=await verified(),id=form.get("notice");
 if(!ctx||!uuid(id))return "denied";
 const result=await ctx.supabase.rpc("dc08m_ack",{p_id:id});
 if(result.error||result.data!==true)return "denied";
 revalidatePath("/"+localeOf(locale)+"/dashboard/governance");
 return "ok";
}
export type Result={status:string;code?:string;expiry?:string};
export async function replaceMandate(_prev:Result,form:FormData):Promise<Result>{
 const ctx=await verified(),denied={status:"denied"};
 const id=form.get("id"),next=form.get("next"),kind=form.get("kind");
 const reason=String(form.get("reason")??"").trim();
 if(!ctx||!uuid(id)||!uuid(next)||next===ctx.userId||!reason||reason.length>500||
    form.get("confirm")!=="yes"||(kind!=="office"&&kind!=="seat"))return denied;
 let end:string|null=null;
 if(kind==="office"){
  const date=String(form.get("end")??"");
  if(!/^20\d\d-\d\d-\d\d$/.test(date))return denied;
  end=date+"T23:59:59Z";
  if(!(Date.parse(end)>Date.now()+72*3600000)||new Date(end).toISOString().slice(0,10)!==date)return denied;
 }
 const result=await ctx.supabase.rpc("dc08m_replace",{p_id:id,p_institutional:kind==="office",p_successor:next,p_reason:reason,p_end:end});
 const row=result.data?.[0];
 if(result.error||typeof row?.access_code!=="string"||!/^[0-9a-f]{64}$/.test(row.access_code)||!Number.isFinite(Date.parse(row.expires_at)))return denied;
 // The old seat disappears on refresh. Keep the one-time response mounted until explicitly closed.
 return {status:"ok",code:row.access_code,expiry:row.expires_at};
}

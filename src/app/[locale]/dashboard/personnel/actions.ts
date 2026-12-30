"use server";
import {getPortalContext} from "@/lib/portal/server";
import {identityPreview} from "@/lib/portal/dc08m";
import {deadline} from "@/lib/portal/dc08n";
import {uuid} from "@/lib/portal/dc08d-model";
import {localeOf} from "@/lib/portal/access";
import {revalidatePath} from "next/cache";
async function client(badge:unknown){
 if(!identityPreview()||!uuid(badge))return null;
 const ctx=await getPortalContext();
 if(ctx.state!=="allowed")return null;
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.sub!==ctx.userId||claims.data.claims.aal!=="aal2")return null;
 return ctx.supabase;
}
export async function attachment(badge:string,slot:number,data:string|null){
 if(!Number.isInteger(slot)||slot<0||slot>10)return null;
 if(data!==null&&(typeof data!=="string"||data.length>(slot===0?85336:320000)||!/^UklGR[A-Za-z0-9+/]+={0,2}$/.test(data)))return null;
 const db=await client(badge);
 if(!db)return null;
 const r=await db.rpc("dc08n_file",{p_badge:badge,p_slot:slot,p_data:data});
 if(r.error||typeof r.data!=="string")return null;
 if(data!==null)return r.data==="ok"?"ok":null;
 return /^UklGR[A-Za-z0-9+/]+={0,2}$/.test(r.data)?"data:image/webp;base64,"+r.data:null;
}
export async function renew(locale:string,_previous:string,form:FormData){
 const badge=form.get("badge"),current=String(form.get("current")),end=deadline(current,String(form.get("end")));
 if(!end||form.get("confirm")!=="yes")return "failed";
 const db=await client(badge);
 if(!db)return "failed";
 const r=await db.rpc("dc08n_renew",{p_badge:badge,p_current:current,p_end:end});
 if(r.error||r.data!==true)return "failed";
 for(const page of ["personnel","governance"])revalidatePath("/"+localeOf(locale)+"/dashboard/"+page);
 return "ok";
}

export async function changeCard(locale:string,_previous:string,form:FormData){
 const badge=form.get("badge"),ticket=form.get("ticket"),reason=String(form.get("reason")??"").trim();
 const op=form.get("op");
 if(form.get("confirm")!=="yes"||!uuid(badge)||!(op==="issue"||op==="revoke"))return "error";
 if(op==="revoke"&&(!uuid(ticket)||reason.length<5||reason.length>300))return "error";
 const db=await client(badge);
 if(!db)return "error";
 const r=await db.rpc("dc09a_card",{p_badge:badge,p_action:op,p_current:op==="issue"?null:ticket,p_reason:op==="issue"?null:reason});
 if(r.error||r.data!==true)return "error";
 revalidatePath("/"+localeOf(locale)+"/dashboard/personnel");
 return "ok";
}

import {createHash} from "node:crypto";
import {identityPreview} from "@/lib/portal/dc08m";
import {getPortalContext} from "@/lib/portal/server";
import {localeOf} from "@/lib/portal/access";
import {uuid} from "@/lib/portal/dc08d-model";

const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"sandbox; default-src 'none'","Referrer-Policy":"no-referrer"};
const deny=()=>new Response(null,{status:404,headers});
async function client(){
 if(!identityPreview())return;
 const ctx=await getPortalContext();
 if(ctx.state!=="allowed")return;
 const {data,error}=await ctx.supabase.auth.getClaims();
 if(!error&&data?.claims.sub===ctx.userId&&data.claims.aal==="aal2")return ctx.supabase;
}
export async function GET(req:Request){
 const q=new URL(req.url).searchParams,id=q.get("id"),file=q.get("file");
 if(!uuid(id)||!uuid(file))return deny();
 const db=await client();
 if(!db)return deny();
 const {data,error}=await db.rpc("dc09e_vault",{op:"download",p_id:id,p_file:file});
 if(error||!data?.content)return deny();
 const bytes=Buffer.from(data.content,"base64");
 if(createHash("sha256").update(bytes).digest("hex")!==data.sha256)return deny();
 return new Response(new Uint8Array(bytes),{headers:{...headers,"Content-Type":"application/pdf","Content-Disposition":'attachment; filename="EDENLIFE-'+file+'.pdf"'}});
}
export async function POST(req:Request,{params}:{params:Promise<{locale:string}>}){
 const size=Number(req.headers.get("content-length"));
 if(req.headers.get("origin")!==new URL(req.url).origin||!Number.isSafeInteger(size)||size<1||size>2113536||!req.headers.get("content-type")?.startsWith("multipart/form-data"))return deny();
 const db=await client();
 if(!db)return deny();
 const form=await req.formData().catch(()=>null);
 if(!form)return deny();
 const id=form.get("id"),revision=Number(form.get("revision")),file=form.get("pdf");
 if(!uuid(id)||!Number.isSafeInteger(revision)||revision<1)return deny();
 let ok=false;
 if(file instanceof File&&file.type==="application/pdf"&&file.size<=2097152&&file.size>=12&&form.getAll("pdf").length===1){
  const {data,error}=await db.rpc("dc09e_vault",{op:"deposit",p_id:id,p_revision:revision,p_content:Buffer.from(await file.arrayBuffer()).toString("base64")});
  ok=!error&&uuid(data);
 }
 const location="/"+localeOf((await params).locale)+"/dashboard/compliance?id="+id+(ok?"":"&vaultError=1")+"#vault";
 return new Response(null,{status:303,headers:{...headers,Location:location}});
}

import {identityPreview} from "@/lib/portal/dc08m";
import {getPortalContext} from "@/lib/portal/server";
import {uuid} from "@/lib/portal/dc08d-model";
export async function GET(req:Request){
 const no=()=>new Response(null,{status:404,headers:{"Cache-Control":"private, no-store"}});
 if(!identityPreview())return no();
 const q=new URL(req.url).searchParams,id=q.get("id")||"",op=q.get("file");
 if(!uuid(id)||(op!=="cv"&&op!=="proof"))return no();
 const ctx=await getPortalContext();
 if(ctx.state!=="allowed")return no();
 const {data,error}=await ctx.supabase.rpc("dc09b_people",{op,p:{id}});
 if(error||typeof data!=="string")return no();
 return new Response(new Uint8Array(Buffer.from(data,"base64")),{headers:{
 "Content-Type":"application/octet-stream","Content-Disposition":'attachment; filename="'+op+'.pdf"',
 "X-Content-Type-Options":"nosniff","Cache-Control":"private, no-store","Content-Security-Policy":"sandbox; default-src 'none'"}});
}

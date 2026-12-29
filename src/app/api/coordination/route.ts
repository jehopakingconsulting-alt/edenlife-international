import {getPortalContext} from "@/lib/portal/server";
import {localeOf} from "@/lib/portal/access";
import {uuid,validMonth} from "@/lib/portal/dc08d-model";
import {rows} from "@/lib/portal/dc08l";
import {workbook,pdf} from "@/lib/portal/dc08l-export";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex"};
 const stop=(status:number)=>new Response(null,{status,headers});
 if(process.env.VERCEL_ENV!=="preview"||process.env.VERCEL_GIT_COMMIT_REF!=="v2/global-platform-preview"||process.env.NEXT_PUBLIC_SUPABASE_URL!=="https://qudimkxtwsckbggugvrn.supabase.co")return stop(404);
 const q=new URL(request.url).searchParams,country=q.get("country"),month=q.get("month"),format=q.get("format"),locale=localeOf(q.get("locale"));
 if(!uuid(country)||!validMonth(month)||(format!=="pdf"&&format!=="xlsx"))return stop(400);
 try{
  const ctx=await getPortalContext();
  if(ctx.state!=="allowed")return stop(403);
  const db=ctx.supabase,identity=await db.auth.getClaims();
  if(identity.error||identity.data?.claims.sub!==ctx.userId||identity.data.claims.aal!=="aal2")return stop(403);
  const scope=await db.rpc("dc08e_context");
  const area=scope.data?.countries?.find((x:{id:string})=>x.id===country);
  if(scope.error||!area)return stop(403);
  const [r,p]=await Promise.all([db.rpc("dc08e_report_overview",{p_country:country,p_period:month+"-01"}),db.rpc("dc08e_pastor_metrics",{p_country:country})]);
  if(r.error||p.error||!r.data||!p.data||r.data.length>=1000||p.data.length>=1000)return stop(503);
  const list=rows(r.data,p.data);
  if(!list.length)return stop(404);
  const title=area.name+"  /  "+month+"  /  "+new Date().toISOString().slice(0,16).replace("T"," ")+" UTC";
  const bytes=format==="pdf"?pdf(list,locale,title):workbook(list,locale,title);
  return new Response(new Uint8Array(bytes),{headers:{...headers,"Content-Type":format==="pdf"?"application/pdf":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","Content-Disposition":'attachment; filename="EDENLIFE-'+month+'.'+format+'"'}});
 }catch{return stop(503)}
}

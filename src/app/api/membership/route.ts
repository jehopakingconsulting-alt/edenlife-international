import {notifyMembership} from "@/lib/edenMail";
import {createClient} from "@/lib/supabase/server";
export async function POST(request:Request){
 const reply=(status:number)=>Response.json({accepted:status===202},{status});
 if(!request.headers.get("content-type")?.startsWith("application/json"))return reply(415);
 const data=await request.json().catch(()=>null);
 if(!data||data.website||data.consent!==true||!["fr","en","es"].includes(data.locale)||
  !["name","city","email","department"].every(k=>typeof data[k]==="string"&&data[k].trim().length>=2&&data[k].length<=254))return reply(400);
 try{
  const db=await createClient();
  const {error,data:ok}=await db.rpc("dc11_submit",{p_kind:"membership",p_name:data.name,p_city:data.city,p_email:data.email,
   p_consent:true,p_department:data.department,p_locale:data.locale});
  if(error||ok!==true)return reply(error?503:400);
  await notifyMembership(data.department);
  return reply(202);
 }catch{return reply(503)}
}

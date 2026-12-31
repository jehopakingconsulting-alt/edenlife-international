import {validBasket} from "@/lib/store";
import {createClient} from "@/lib/supabase/server";
export async function POST(request:Request){
 const reply=(status:number)=>Response.json({received:status===200},{status});
 if(!request.headers.get("content-type")?.startsWith("application/json"))return reply(415);
 const body=await request.json().catch(()=>null);
 if(!body||body.website||body.consent!==true||!validBasket(body.items)||
    !["fr","en","es"].includes(body.locale)||typeof body.name!=="string"||
    body.name.trim().length<2||body.name.length>120||typeof body.email!=="string"||
    body.email.length>254||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email.trim())||
    typeof body.ref!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.ref))return reply(400);
 try{
  const db=await createClient();
  const {data,error}=await db.rpc("dc12_price_request",{p_ref:body.ref,p_name:body.name.trim(),
    p_email:body.email.trim(),p_locale:body.locale,p_items:body.items,p_consent:true});
  return reply(!error&&data===true?200:503);
 }catch{return reply(503)}
}

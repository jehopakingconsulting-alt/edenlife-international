import {createHash} from "node:crypto";

// Per-instance burst protection. Configure the shared provider limit before opening subscriptions.
const pending=new Map<string,number>();
export async function POST(request:Request){
  const reply=(status:number)=>Response.json({accepted:status===202},{status});
  if(!request.headers.get("content-type")?.startsWith("application/json"))return reply(415);
  const body=await request.json().catch(()=>null);
  const email=typeof body?.email==="string"?body.email.trim().toLowerCase():"";
  const lang=body?.locale;
  if(!["fr","en","es"].includes(lang)||body.consent!==true||body.website||
    email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||email.split("@").length!==2)return reply(400);
  async function queue(){
    if(!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)return reply(503);
    try{
      const {createClient}=await import("@/lib/supabase/server");
      const db=await createClient();
      const result=await db.rpc("dc11_submit",{p_kind:"newsletter",p_email:email,p_locale:lang,p_consent:true});
      if(!result.error&&result.data===true)return Response.json({accepted:true,queued:true},{status:202});
    }catch{/* Do not claim a subscription when storage fails. */}
    return reply(503);
  }
  const key=process.env.ELI_BREVO_API_KEY;
  const list=Number(process.env["ELI_BREVO_LIST_"+lang.toUpperCase()]);
  const template=Number(process.env["ELI_BREVO_TEMPLATE_"+lang.toUpperCase()]);
  const origin=process.env.ELI_NEWSLETTER_ORIGIN;
  if(!key||!origin||!/^https:\/\/[a-z0-9.-]+$/i.test(origin)||
    ![list,template].every(id=>Number.isSafeInteger(id)&&id>0))return queue();
  const id=createHash("sha256").update(email).digest("hex");
  const now=Date.now();
  for(const [k,until] of pending)if(until<=now)pending.delete(k);
  if(pending.has(id)||pending.size>=50)return reply(429);
  pending.set(id,now+60000);
  try{
    const res=await fetch("https://api.brevo.com/v3/contacts/doubleOptinConfirmation",{
      method:"POST",headers:{"api-key":key,"content-type":"application/json"},
      body:JSON.stringify({email,includeListIds:[list],templateId:template,redirectionUrl:origin+"/"+lang+"#newsletter"}),
      signal:AbortSignal.timeout(8000)
    });
    if(res.ok)return reply(202);
  }catch{/* Do not expose provider errors or personal data. */}
  return queue();
}

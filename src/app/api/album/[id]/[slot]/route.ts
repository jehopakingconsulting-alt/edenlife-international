import sharp from "sharp";
import {identityPreview} from "@/lib/portal/dc08m";
import {createClient} from "@/lib/supabase/server";
export const dynamic="force-dynamic";
export async function GET(_:Request,{params}:{params:Promise<{id:string;slot:string}>}){
 const {id,slot}=await params;
 const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
 const missing=()=>new Response(null,{status:404,headers});
 if(!identityPreview()||!/^[a-f0-9-]{36}$/.test(id)||!/^([1-9]|10)$/.test(slot))return missing();
 try{
  const db=await createClient();
  const {data,error}=await db.rpc("dc08s_photo",{ident:id,idx:Number(slot)});
  if(error||!data)return missing();
  const image=sharp(Buffer.from(data,"base64"),{limitInputPixels:2000000});
  if((await image.metadata()).format!=="webp")return missing();
  const buf=await image.resize({width:1200,withoutEnlargement:true}).webp({quality:84}).toBuffer();
  return new Response(new Uint8Array(buf),{headers:{...headers,"Content-Type":"image/webp"}});
 }catch{return missing()}
}

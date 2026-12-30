const fs=require("node:fs"),assert=require("node:assert/strict"),ts=require("typescript"),React=require("react"),sharp=require("sharp");
const mocks={"react":{...React,useState:()=>[null,()=>{}]}};
function load(path){
 const out={};
 new Function("exports","require",ts.transpileModule(fs.readFileSync("src/"+path,"utf8"),{compilerOptions:{esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(out,k=>mocks[k]||require(k));
 return out;
}
(async()=>{
 let redirect="",mode="invalid",calls=0;
 global.window={location:{replace:p=>redirect=p}};
 const email="test@example.invalid";
 mocks["@/lib/supabase/client"]={createClient:()=>({auth:{getUser:async()=>({data:{user:mode==="busy"?{}:null}}),verifyOtp:async input=>{
  calls++;assert.equal(input.type,"invite");assert.equal(input.email,email);
  return {data:{session:mode==="valid"?{}:null,user:{email}}};
 }}})};
 const invite=load("components/Invitation.tsx").default;
 for(const locale of ["fr","en","es"]){
  const form=invite({locale}).props.children.find(c=>c.type==="form");
  for(mode of ["busy","invalid","valid"]){
   redirect="";
   const start=calls;
   global.FormData=class {get(k){return k==="email"?email:"test-only"}};
   await form.props.onSubmit({preventDefault(){},currentTarget:{reset(){}}});
   assert.equal(calls-start,mode==="busy"?0:1);
   assert.equal(redirect,mode==="valid"?"/"+locale+"/reset-password":"");
   console.log("PASS invitation",locale,mode);
  }
 }
 let preview=false,photo=null;
 mocks["@/lib/portal/dc08m"]={identityPreview:()=>preview};
 mocks["@/lib/supabase/server"]={createClient:async()=>({rpc:async()=>({data:photo})})};
 const read=load("app/api/album/[id]/[slot]/route.ts").GET;
 const request=slot=>read(null,{params:{id:"a".repeat(36),slot}});
 assert.equal((await request("1")).status,404);
 preview=true;
 assert.equal((await request("1")).status,404);
 photo="invalid";assert.equal((await request("1")).status,404);
 photo=(await sharp({create:{width:10,height:10,channels:3,background:"green"}}).webp().toBuffer()).toString("base64");
 assert.equal((await request("11")).status,404);
 const res=await request("1");assert.equal(res.status,200);
 assert.equal(res.headers.get("content-type"),"image/webp");
 assert.match(res.headers.get("cache-control"),/no-store/);
 console.log("PASS WebP rendering, missing, invalid, bounds, preview, cache");
})().catch(e=>{console.error(e.message);process.exitCode=1})

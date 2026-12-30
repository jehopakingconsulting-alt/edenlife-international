const fs=require("node:fs"),ts=require("typescript"),assert=require("node:assert/strict"),{renderToStaticMarkup:html}=require("react-dom/server");
const folder="src/app/[locale]/dashboard/compliance/";
const mocks={"next/navigation":{notFound(){throw Error("404")},redirect(p){throw Error(p)}},"@/lib/portal/dc08m":{identityPreview:()=>preview},"@/lib/portal/access":{localeOf:l=>l},"@/lib/portal/dc08d-model":{uuid:()=>true},"@/components/MfaPanel":()=>"MFA","./actions":{registerAction:()=>{}}};
function load(file){
 const exports={};
 new Function("exports","require",ts.transpileModule(fs.readFileSync(folder+file,"utf8"),{compilerOptions:{esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(exports,k=>mocks[k]||require(k));
 return exports;
}
let preview=true,aal="aal2",allowed=true,state="allowed";
const row={id:"test",title:"<b>private</b>",body:"<script>alert(1)</script>",category:"conflict",revision:1,due:"2020-10-10",state:"draft",own:true,assigned:false,evidence:"test",history:[]};
const list={records:[row],reviewers:[]};
mocks["@/lib/portal/server"]={getPortalContext:async()=>({state,userId:"u",supabase:{auth:{getClaims:async()=>({data:{claims:{sub:"u",aal}}})},rpc:async(_,arg)=>({data:allowed?(arg.op==="list"?list:row):null})}})};
const bytes=Buffer.from("%PDF-1.7 mock %%EOF");
const id="eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
let hash=require("node:crypto").createHash("sha256").update(bytes).digest("hex");
mocks["@/lib/portal/dc08d-model"].uuid=x=>x===id;
mocks["@/lib/portal/server"]={getPortalContext:async()=>({state,userId:"u",supabase:{auth:{getClaims:async()=>({data:{claims:{sub:"u",aal}}})},rpc:async(name,arg)=>{
 assert.equal(name,"dc09e_vault");assert.equal(arg.p_id,id);
 if(arg.op==="deposit"){assert.equal(arg.p_content,bytes.toString("base64"));return {data:id}}
 return {data:{content:bytes.toString("base64"),sha256:hash}}
}}})};
const {GET,POST}=load("vault/route.ts");
const origin="https://preview.example",url=origin+"/fr/dashboard/compliance/vault?id="+id+"&file="+id;
async function upload(o=origin,type="application/pdf"){
 const f=new FormData();f.set("pdf",new File([bytes],"private.pdf",{type}));f.set("id",id);f.set("revision","1");
 const r=new Request(url,{method:"POST",body:f,headers:{origin:o}});
 r.headers.set("content-length",String((await r.clone().arrayBuffer()).byteLength));
 return POST(r,{params:Promise.resolve({locale:"fr"})});
}
(async()=>{
 assert.equal((await upload()).headers.get("location"),"/fr/dashboard/compliance?id="+id+"#vault");
 assert.equal((await upload("https://other.example")).status,404);
 assert.match((await upload(origin,"text/plain")).headers.get("location"),/vaultError/);
 const response=await GET(new Request(url));
 assert.match(response.headers.get("content-disposition"),/attachment/);
 assert.match(response.headers.get("cache-control"),/no-store/);
 assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes);
 hash="bad";assert.equal((await GET(new Request(url))).status,404);
 aal="aal1";assert.equal((await upload()).status,404);
 aal="aal2";preview=false;assert.equal((await upload()).status,404);
 console.log("PASS deposit, origin, MIME, download, headers, integrity, MFA, preview");
})().catch(e=>{console.error(e);process.exitCode=1})

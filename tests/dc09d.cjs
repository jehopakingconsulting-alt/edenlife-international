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
const {kinds,words}=mocks["./text"]=load("text.ts"),page=load("page.tsx").default;
(async()=>{
 for(const locale of ["fr","en","es"]){
 const run=async(q={id:"test"})=>html(await page({params:{locale},searchParams:q}));
 const t=words[locale];row.own=true;row.state="draft";row.assigned=false;
 for(const add of kinds){const v=await run({add});assert.ok(v.includes('value="create"'));assert.equal(/required/.test(v.match(/<input[^>]+name="due"[^>]*>/)[0]),["filing","accreditation"].includes(add))}
 assert.ok((await run({filter:"0"})).includes("&lt;b&gt;private"));
 assert.ok((await run()).includes(t.ui[9]));
 row.state="review";assert.ok(!(await run()).includes('value="approve"'));
 row.own=false;row.assigned=true;const review=await run();
 assert.ok(review.includes('value="approve"')&&review.includes('value="recuse"')&&review.includes("&lt;script&gt;alert(1)")&&!review.includes("<script>alert(1)"));
 row.state="approved";assert.ok(!(await run()).includes("<form"));
 allowed=false;await assert.rejects(run(),/404/);allowed=true;
 aal="aal1";assert.equal(await run(),"MFA");aal="aal2";
 state="visitor";await assert.rejects(run(),/login/);state="allowed";
 preview=false;await assert.rejects(run(),/404/);preview=true;
 console.log("PASS",locale,"8 categories, filters, review, privacy, MFA, visitor, Preview");
 }
})().catch(e=>{console.error(e);process.exitCode=1});

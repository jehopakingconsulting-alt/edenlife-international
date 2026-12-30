const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict'),React=require('react'),{renderToStaticMarkup:html}=require('react-dom/server');
const mocks={'./Print':()=>null,'./actions':{assess:()=>{}},'@/components/MfaPanel':()=>null,'@/lib/portal/dc08m':{identityPreview:()=>true},'next/navigation':{notFound(){throw Error("404")}}};
function load(path){
 const out={};
 new Function('exports','require',ts.transpileModule(fs.readFileSync('src/'+path,'utf8'),{compilerOptions:{esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(out,k=>mocks[k]||require(k));
 return out;
}
const data=mocks['@/lib/portal/dc09a']=load('lib/portal/dc09a.ts');
mocks['@/lib/portal/access']=load('lib/portal/access.ts');
mocks['@/lib/portal/dc08d-model']={uuid:()=>true};
const row={ref:'b0000000-0000-4000-8000-000000000000',own:true,name:'Test',onboarding:true,attempts:0};
mocks['@/lib/portal/server']={getPortalContext:async()=>({state:'allowed',userId:'test',supabase:{rpc:async()=>({data:[row]}),auth:{getClaims:async()=>({data:{claims:{sub:'test',aal:'aal2'}}})}}})};
const page=load('app/[locale]/dashboard/academy/page.tsx').default;
(async()=>{
 assert.equal(data.roles.length,40);
 for(const locale of ['fr','en','es']){
 const render=async()=>html(await page({params:{locale},searchParams:{ref:row.ref}}));
 for(const r of data.roles){
 Object.assign(row,{job:r.code,area:r.scope});
 assert.ok(data.duty(r.code,locale),r.code);
 const body=await render();
 assert.equal((body.match(/type="radio"/g)||[]).length,9);
 assert.ok(body.includes('value="'+r.code+'"'));
 }
 row.own=false;assert.ok(!(await render()).includes('<form'));
 row.own=true;row.certificate='proof-internal';row.assessed='2026-12-30';
 const certificate=await render();assert.ok(!certificate.includes('<form')&&certificate.includes('proof-internal'));row.certificate=null;
 console.log('PASS',locale,40,'roles, observer, certificate');
 }
})().catch(e=>{console.error(e);process.exitCode=1});

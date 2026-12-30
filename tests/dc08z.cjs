const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript'),React=require('react');
const render=require('react-dom/server').renderToStaticMarkup;
const mocks={"next/link":{default:"a"},"@/components/CountryPicker":{default:()=>null},"@/components/MfaPanel":{default:()=>"MFA"},"@/lib/portal/dc08m":{identityPreview:()=>true}};
function load(path){
 const out={};
 new Function('exports','require',ts.transpileModule(fs.readFileSync('src/'+path,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText)(out,id=>mocks[id]??require(id));
 return out;
}
const base='app/[locale]/dashboard/';
for(const k of ["countries","access","dc08d-model"])mocks["@/lib/portal/"+k]=load("lib/portal/"+k+".ts");
mocks["../territories/model"]=load(base+"territories/model.ts");
mocks["./Tree"]=load(base+"global/Tree.tsx");
mocks["./atlas"]=load(base+"global/atlas.ts");
for(const [iso] of mocks["@/lib/portal/countries"].countries)assert.equal(mocks["./atlas"].anchors[iso].length,2);
const id="12345678-1234-1234-1234-123456789012";
const countries=[{name:"Haïti",iso_code:"HT",units:1,total:3,filled:1,pending:1,id}];
let dg=true,aal="aal2",calls=0;
const supabase={auth:{getClaims:async()=>({data:{claims:{sub:"test",aal}}})},rpc:async n=>{
 if(n==="dc08e_context")return {data:{dg,countries}};
 assert.equal(n,"dc08z_network");calls++;
 return {data:{countries,asof:"2026-12-30",units:[{id:"u",name:"Nord",level:1,code:"N",slots:3}],offices:[{scope:"international",code:"CI",state:"vacant"}],seats:["active","pending","vacant"].map((state,i)=>({code:"TEST"+i,state,unit_id:"u",deadline:i===1?"2027-01-02":null}))}};
}};
mocks["@/lib/portal/server"]={getPortalContext:async()=>({state:"allowed",role:"executive_management",userId:"test",supabase})};
const view=load(base+"global/page.tsx").default;
(async()=>{
 for(const locale of ["fr","en","es"]){
  const page=async()=>render(await view({params:{locale},searchParams:{}}));
  dg=true;aal="aal2";
  const html=await page();
  for(const part of ["#seats","33 %","TEST0","TEST1","TEST2","Nord","CI ·"])assert.ok(html.includes(part),part);
  dg=false;assert.ok(!(await page()).includes("TEST0"));
  dg=true;aal="aal1";assert.equal(await page(),"MFA");
 }
 assert.equal(calls,3);
 console.log("PASS · 249 anchors, DG view, MFA, restricted access, network counts and seats");
})().catch(e=>{console.error(e);process.exitCode=1});

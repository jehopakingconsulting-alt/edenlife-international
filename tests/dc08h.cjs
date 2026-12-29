// Run from repository root with node tests/dc08h.cjs
const fs=require("node:fs"),ts=require("typescript"),assert=require("node:assert/strict");
const React=require("react"),{renderToStaticMarkup:html}=require("react-dom/server");
const root="src/app/[locale]/dashboard/pilotage/";
let ctx,subject,aal,code,writer,called,passed=0;
function check(label,value){assert.ok(value,label);console.log("PASS",label);passed++}
const mocks={"@/components/PrivateFiles":{default:()=>null},"@/lib/portal/server":{getPortalContext:async()=>ctx},"next/cache":{revalidatePath:()=>{}},
"next/navigation":{redirect:url=>{throw Error(url)}},"@/components/MfaPanel":{default:()=>React.createElement("span",null,"MFA")},
"next/link":{default:({href,children})=>React.createElement("a",{href},children)}};
function load(path){
 const js=ts.transpileModule(fs.readFileSync(path,"utf8"),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const out={};new Function("exports","require",js)(out,s=>mocks[s]||require(s));return out;
}
for(const name of ["access","dc08h","dc08d-model"])mocks["@/lib/portal/"+name]=load("src/lib/portal/"+name+".ts");
const {overview,pages}=mocks["@/lib/portal/dc08h"];
mocks["./actions"]=load(root+"actions.ts");
mocks["./Seats"]=load(root+"Seats.tsx");
mocks["@/lib/portal/dc08l"]=mocks["../lib/portal/dc08l"]=load("src/lib/portal/dc08l.ts");
mocks["@/components/ExecutiveMap"]=load("src/components/ExecutiveMap.tsx");
const page=load(root+"page.tsx").default;
const id=n=>"12345678-1234-4234-8234-"+String(n).padStart(12,"0");
const ht=id(1),other=id(2),uid=id(3),unit=id(4);
const areas=Array.from({length:11},(_,i)=>({unit_name:"Dept"+i,unit_id:id(i+4),submitted:String(i),reviewed:"1",approved:"300",goal:1000}));
const offices=["missing","draft","submitted","approved","correction_requested"].map((status,i)=>({country_id:ht,scope:"national",code:"N"+i,status,late:true,due_at:"2027-01-05T12:00:00Z"}));
offices.push({...offices[0],country_id:other,code:"OUTSIDE"},{...offices[0],country_id:null,code:"PDG"});
const reports=[{unit_id:unit,unit_name:"Dept0",expected:"10",missing:"2",received:"8",late:"3"}];
const v=overview(areas,reports,offices,ht);
check("objectifs et admissions",v.goal===11000&&v.approved===3300);
check("file triée",v.queue===66&&v.regions[0].waiting===11);
check("retards et absences distincts",v.late===3&&v.missing===2&&v.received===8);
check("CA inclus, hors pays exclu",v.pending.map(x=>x.code).join()==="N0,N1,PDG");
check("correction indépendante",v.corrections.length===1);
check("pagination bornée",pages("2")===2&&pages("-5")===1&&pages("1000000")===1);
const db={auth:{getClaims:async()=>({data:{claims:{sub:subject,aal}}})},
 from:table=>{
 const data=({dc08_countries:[{id:ht,name:"Haïti"}],dc08_audit:[],dc08_units:[{id:unit,name:"Dept0"}],dc08_positions:[{code:"CD",title_fr:"Coordination"}],dc08_slots:[{id:id(30),position_code:"CD"}],dc08_mandates:[]})[table];
 return {data,select(){return this},eq(){return this},limit(){return this},order(){return this},in(){return this},is(){return this}};
 },
 rpc:async(name,args)=>{
 called=name;
 if(name==="dc08_issue_invite")return writer?{data:[{access_code:code,expires_at:"2027-01-02"}]}:{error:true};
 if(name.startsWith("dc08_revoke"))return {error:!writer};
 const data=({dc08e_context:{dg:writer,countries:[{id:ht,name:"Haïti"}]},dc08e_my_appointments:[{is_active:true,code:writer?"PDG":"DOSA",country_id:ht}],dc08f_dashboard:offices,dc08e_report_overview:reports,dc08e_pastor_metrics:areas,dc08_list_invites:[]})[name];
 assert.ok(data,name);return {data};
 }};
async function render(locale="fr",country=ht){return html(await page({params:{locale},searchParams:{country,month:"2026-12"}}))}
(async()=>{
 ctx={state:"visitor"};await assert.rejects(render(),/fr\/login/);check("visiteur redirigé",true);
 ctx={state:"allowed",userId:uid,supabase:db,role:"executive_management"};
 subject=uid;aal="aal1";check("AAL1 demande MFA",(await render()).includes("MFA"));
 aal="aal2";subject=other;check("identité incohérente",(await render()).includes("indisponible"));
 subject=uid;writer=true;
 check("pays absent du périmètre",(await render("fr",other)).includes("indisponible"));
 for(const locale of ["fr","en","es"]){
 const out=await render(locale);check("rendu DG "+locale,out.includes("Dept10")&&out.includes("Coordination")&&!out.includes("OUTSIDE")&&out.includes("PDG")&&out.includes("/"+locale+"/dashboard/governance"));
 }
 writer=false;ctx.role="coordinator";const d=await render();
 check("supervision DOSA sans émission",d.includes("DOSA")&&!d.includes("Générer un code"));
 const submit=async(operation,reason="",user=other)=>{called=null;return mocks["./actions"].manage("fr",{},new Map(Object.entries({operation,id:unit,reason,user})))};
 code="a".repeat(64);
 check("refus SQL respecté",!(await submit("issue")).token);
 writer=true;aal="aal1";check("action AAL1 bloquée",!(await submit("issue")).token&&!called);
 aal="aal2";check("auto-attribution bloquée",!(await submit("issue","",uid)).token&&!called);
 check("code après émission",(await submit("issue")).token===code);
 check("motif obligatoire",(await submit("invite"," ")).status==="denied"&&!called);
 for(const k of ["mandate","invite"])check("révocation "+k,(await submit(k,"Fin de mission")).status==="ok"&&called==="dc08_revoke_"+k);
 check("opération inconnue",(await submit("admin")).status==="denied"&&!called);
 console.log("TOTAL",passed,"PASS");
})().catch(e=>{console.error(e);process.exitCode=1})

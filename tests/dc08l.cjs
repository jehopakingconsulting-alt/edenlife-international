const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict'),React=require('react'),html=require('react-dom/server').renderToStaticMarkup;
let state='allowed',sub='actor',aal='aal2',fail=false,scope=true,n=0;
const country='12345678-1234-4321-8765-123456789abc';
const names=['Ouest 1','Ouest 2','Artibonite','Centre','Grand’Anse','Nippes','Nord','Nord-Est','Nord-Ouest','Sud','Sud-Est'];
const regions=names.map((unit_name,i)=>({unit_id:'u'+i,unit_name,submitted:i,reviewed:1,approved:50+i*9,goal:1000}));
const reports=regions.map(({unit_id,unit_name},i)=>({unit_name,unit_id,expected:10,received:10-i%4,missing:i%4,late:i%3}));
const db={auth:{getClaims:async()=>({data:{claims:{aal,sub}}})},rpc:async name=>{
 if(name==='dc08e_context')return {data:{countries:scope?[{id:country,name:'Haïti'}]:[]}};
 if(fail)return {error:true};
 return {data:name==='dc08e_report_overview'?reports:regions}
}};
const mocks={'@/lib/portal/server':{getPortalContext:async()=>({state,userId:'actor',supabase:db})}};
function load(file){
 const out={};
 new Function('exports','require',ts.transpileModule(fs.readFileSync('src/'+file,'utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(out,k=>mocks[k]||require(k));
 return out;
}
for(const mod of ['access','dc08d-model','dc08l','dc08l-export']){
 mocks['@/lib/portal/'+mod]=mocks['./'+mod]=mocks['../lib/portal/'+mod]=load('lib/portal/'+mod+'.ts')
}
const {GET}=load('app/api/coordination/route.ts'),MapView=load('components/ExecutiveMap.tsx').default;
const {alerts,rows,rates,total,selectRows}=mocks['./dc08l'];
const {pdf,workbook}=mocks['./dc08l-export'];
const list=rows(reports,regions),summary=total(list,'Total');
function check(name,value){assert.ok(value,name);console.log('PASS',name);n++}
const quiet={late:0,correction_requested:0,awaiting_review:0,awaiting_approval:0,rejected:0,position_code:"CD"};
const queue=alerts([quiet,{...quiet,late:2,rejected:1},{...quiet,position_code:"AMB",correction_requested:"1"}]);
check("alerts overlap and order",queue.length===2&&queue[0].counts[0]===2&&queue[1].counts[1]===1);
check("no false alert",alerts([quiet]).length===0);
check("pending decisions",alerts([{...quiet,awaiting_review:2},{...quiet,awaiting_approval:4}]).length===2);
check('11 / 11000',list.length===11&&summary.goal===11000);
check('weighted receipt',rates(summary)[0]===Math.round(summary.received*1000/110)/1000);
check('deadline overlap',rates({expected:10,received:8,late:3,missing:2})[1]===.7);
check('no denominator',rates({expected:0,received:0,late:0}).every(x=>x===null));
check('no pastoral data',rows(reports,[])[0].approved===null);
check('no report data',rows([],regions)[0].received===null);
check('no hidden units',rows([],regions.slice(0,1)).length===1);
check('sort',list[0].late===2);
check('deadlines',selectRows(list,1).every(x=>x.late>0));
check('missing',selectRows(list,2).every(x=>x.missing>0));
check('pastors',selectRows(list,3).length===11);
assert.throws(()=>rows([...reports,reports[0]],regions));
assert.throws(()=>rows([{...reports[0],late:-1}],regions));
assert.throws(()=>rows([{...reports[0],received:11}],regions));
for(const locale of ['fr','en','es']){
 const view=html(React.createElement(MapView,{locale,list,country,month:'2026-12'}));
 check(locale+' map',view.match(/<rect /g)?.length===11&&view.includes('<select'));
 check(locale+' downloads',view.includes('format=pdf')&&view.includes('format=xlsx'));
 if(process.argv[2])fs.writeFileSync(process.argv[2]+'/'+locale+'.html',view);
}
if(process.argv[2]){
 const title='EXEMPLE FICTIF  /  Haïti  /  2026-12';
 fs.writeFileSync(process.argv[2]+'/EDENLIFE-DC08L-Exemple.pdf',pdf(list,'fr',title));
 fs.writeFileSync(process.argv[2]+'/EDENLIFE-DC08L-Exemple.xlsx',workbook(list,'fr',title));
 fs.writeFileSync(process.argv[2]+'/matrix.json',JSON.stringify(list));
 fs.writeFileSync(process.argv[2]+'/multi.pdf',pdf([...list,...list],'fr',title));
}
const request=(format='pdf',month='2026-12')=>GET(new Request('https://example.invalid/api/coordination?country='+country+'&month='+month+'&format='+format));
(async()=>{
 process.env.VERCEL_ENV='production';
 check('production disabled',(await request()).status===404);
 Object.assign(process.env,{VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'v2/global-platform-preview',NEXT_PUBLIC_SUPABASE_URL:'https://qudimkxtwsckbggugvrn.supabase.co'});
 check('invalid month',(await request('pdf','2026-99')).status===400);
 check('invalid format',(await request('html')).status===400);
 state='visitor';check('visitor',(await request()).status===403);state='allowed';
 sub='wrong';check('identity mismatch',(await request()).status===403);sub='actor';
 aal='aal1';check('MFA required',(await request()).status===403);aal='aal2';
 scope=false;check('country refused',(await request()).status===403);scope=true;
 fail=true;check('RPC outage',(await request()).status===503);fail=false;
 for(const fmt of ['pdf','xlsx']){
  const r=await request(fmt);
  check(fmt+' authorized',r.status===200&&r.headers.get('cache-control').includes('no-store')&&(await r.arrayBuffer()).byteLength>1000);
 }
 console.log('TOTAL',n,'PASS + 3 invalid datasets rejected');
})().catch(e=>{console.error(e);process.exitCode=1})

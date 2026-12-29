const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript');
const React=require('react'),html=require('react-dom/server').renderToStaticMarkup;
const mocks={'next/link':{default:({href,children})=>React.createElement("a",{href},children)}};
function load(file){
 const out={};
 new Function('exports','require',ts.transpileModule(fs.readFileSync('src/'+file,'utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(out,k=>mocks[k]||require(k));
 return out;
}
mocks['./dc08d-model']=load('lib/portal/dc08d-model.ts');
const {priorities,period}=load('lib/portal/dc08k.ts'),Desk=load('components/InstitutionDesk.tsx').default;
const id='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222';
const country={id,name:'Haïti'},month='2026-12';
const render=(data,locale='fr')=>html(React.createElement(Desk,{locale,data}));
let passed=0;
function test(name,ok){assert.ok(ok,name);console.log('PASS',name);passed++}
function actor(role,aal='aal2',overrides={},sub='user'){
 const calls=[];
 const rpc=async(name,args)=>{
 calls.push({name,args});
 const fixtures={
 dc08e_context:{dg:false,countries:[],positions:[]},dc08d_context:{allowed:false},dc08e_my_appointments:[],dc08f_territorial_sources:[],
 dc08d_dashboard:[{expected:30,received:21,late:3,missing:9,awaiting_review:8,correction_requested:4}],
 dc08e_pastor_metrics:Array.from({length:11},()=>({submitted:2,reviewed:1,approved:0,goal:1000})),
 dc08f_dashboard:[{status:'correction_requested'}],dc08j:{items:[{mine:false,state:'pending'},{mine:true,state:'pending'},{mine:false,state:'approved'}]},...overrides};
 if(fixtures[name]==='fail')return {error:true,data:null};
 if(fixtures[name]==='throw')throw Error();
 return {data:fixtures[name],error:null};
 };
 return {role,userId:'user',state:'allowed',calls,supabase:{rpc,auth:{getClaims:async()=>({data:{claims:{sub,aal}}})},from:()=>({select:()=>({is:async()=>({count:5,error:null})})})}};
}
(async()=>{
 const today=new Date('2026-12-29T04:00Z');
 test('invalid period',period('2026-13',today)===month&&period(['2020-01'],today)===month);
 test('valid period',period('2026-11',today)==='2026-11');
 for(const role of ['member','ambassador','coordinator','administrator','executive_management']){
 const c=actor(role,'aal1');
 const res=await priorities(c,month);
 test('AAL1 '+role,c.calls.length===0&&(role==='member'?res.personal&& !render(res).includes('pilotage'):res===null));
 const wrong=actor(role,'aal2',{},'other');
 test('identity '+role,(await priorities(wrong,month))===null&&!wrong.calls.length);
 }
 const ordinary=actor('member');
 const markup=render(await priorities(ordinary,month));
 test('no implicit appointment',!/(pilotage|territorial-reports|institutional-reports|checkpoint|#pastors|Modération)/.test(markup));
 const amb=actor('ambassador','aal2',{dc08d_context:{allowed:true},dc08f_territorial_sources:[{}]});
 const a=render(await priorities(amb,month));
 test('ambassador',a.includes('territorial-reports')&&a.includes('#notifications')&&!a.includes('pilotage')&&!a.includes('institutional-reports'));
 const access={dc08e_context:{dg:true,countries:[country,{id:other,name:'Canada'}],positions:[{}]},dc08d_context:{allowed:true},dc08e_my_appointments:[{is_active:true},{is_active:false}]};
 const env={EDENLIFE_DC08J:'enabled',VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'v2/global-platform-preview',NEXT_PUBLIC_SUPABASE_URL:'https://qudimkxtwsckbggugvrn.supabase.co'};
 Object.assign(process.env,env);
 const full=actor('executive_management','aal2',access);
 const d=await priorities(full,month,id);
 test('metrics',d.appointments===1&&d.unread===5&&d.departments===11&&d.waiting===33&&d.pending===1&&d.correction===1&&d.totals.received===21);
 for(const locale of ['fr','en','es']){
 const body=render(d,locale);
 test(locale+' seven cards',(body.match(/<article/g)||[]).length===7);
 test(locale+' paths',['pilotage','governance','checkpoint','territorial-reports','institutional-reports','media'].every(x=>body.includes('/'+locale+'/dashboard/'+x)));
 test(locale+' anchors', ['#pastors','#notifications','#announcements'].every(x=>body.includes(x)));
 if(process.argv[2])fs.writeFileSync(process.argv[2]+'/'+locale+'.html',body);
 }
 const otherCountry=await priorities(full,month,other);
 test('permitted filter',otherCountry.country.id===other);
 const invalid=actor('coordinator','aal2',{dc08e_context:{countries:[country],positions:[]}});
 const denied=await priorities(invalid,month,other);
 test('forbidden country',denied.partial&&!denied.pilot&&!invalid.calls.some(x=>x.name==='dc08e_pastor_metrics'));
 const err=await priorities(actor('administrator','aal2',{...access,dc08d_dashboard:'fail',dc08e_pastor_metrics:'throw',dc08j:'fail'}),month);
 test('partial outage',err.partial&&err.totals===null&&err.pending===undefined&&err.waiting===undefined&&render(err).includes('indisponibles'));
 process.env.VERCEL_ENV='production';
 const off=actor('administrator','aal2',access);
 await priorities(off,month);
 test('preview only',!off.calls.some(x=>x.name==='dc08j'));
 console.log('TOTAL',passed,'PASS')
})().catch(e=>{console.error(e);process.exitCode=1});

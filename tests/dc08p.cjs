const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict'),React=require('react'),html=require('react-dom/server').renderToStaticMarkup;
const id='12345678-1234-4321-8765-123456789abc';
const row={badge:id,serial:'ELI-123456789ABC',full_name:'Personne fictive',area:'national',position_code:'DN',title_fr:'Direction nationale',country:'Haïti',territory:'',starts:'2026-01-01',ends:'2090-01-01',own:true,can_open:true,can_renew:false,renewals:0};

let sub='actor',aal='aal2',state='allowed',calls=[],dg=true,role='executive_management',fail=false,n=0;
const db={auth:{getClaims:async()=>({data:{claims:{aal,sub}}})},rpc:async(name,args)=>{
 calls.push([name,args]);if(fail)return {error:true};
 return {data:name==='dc08n_directory'?[row]:name==='dc08e_context'?{dg,countries:[{id,name:'Haïti'}]}:name==='dc08p_command'?sample:name==='dc08p_tasks'?[task]:id}
}};
const mocks={'@/lib/portal/server':{getPortalContext:async()=>({state,role,userId:'actor',supabase:db})},'next/cache':{revalidatePath:()=>{}},
 'next/navigation':{redirect:path=>{throw Error(path)},notFound:()=>{throw Error('404')}},
 'next/link':({prefetch,...props})=>React.createElement('a',props),'next/image':({unoptimized,...props})=>React.createElement('img',props),'@/components/MfaPanel':()=>React.createElement('p',null,'MFA'),
 '@/lib/vendor/QRCode':require('../src/lib/vendor/QRCode')};
function load(file){
 const out={};
 new Function('exports','require',ts.transpileModule(fs.readFileSync('src/'+file,'utf8'),{compilerOptions:{esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(out,k=>mocks[k]||require(k));
 return out;
}
for(const mod of ['access','dc08d-model','dc08h','dc08m','dc08l','dc08p'])mocks['@/lib/portal/'+mod]=mocks['./'+mod]=load('lib/portal/'+mod+'.ts');
const base='app/[locale]/dashboard/';
mocks['@/components/PortalLogout']=()=>null;
mocks['@/components/PortalShell']={PortalNotice:()=>null};
mocks['../lib/portal/dc08l']=mocks['./dc08l'];
mocks['@/components/ExecutiveMap']=load('components/ExecutiveMap.tsx');
const {decide}=mocks['./actions']=load(base+'decisions/actions.ts');
const {overview,parseDecision,actions,words}=mocks['./dc08p'];
const home=load(base+'page.tsx').default,page=load(base+'command/page.tsx').default,decisions=load(base+'decisions/page.tsx').default;
const names=['Ouest 1','Ouest 2','Artibonite','Centre','Grand’Anse','Nippes','Nord','Nord-Est','Nord-Ouest','Sud','Sud-Est'];
const units=names.map((unit_name,i)=>({unit_id:id.slice(0,-1)+i.toString(16),unit_name,expected:10,received:10-i%4,missing:i%4,late:i%3}));
const pastors=units.map(({unit_name,unit_id},i)=>({unit_id,unit_name,goal:1000,approved:50+9*i,submitted:i,reviewed:1}));
const sample={today:'2026-12-29',reports:{expected:110,received:95,overdue:6,late:4,ambExpected:30,ambReceived:24,corrections:2},offices:{expected:20,received:18,overdue:1},units,pastors,ambassadors:30,
pending:2,invites:3,expiring:4,signatures:2,review:4,alerts:3,receipts:2,lateTasks:2,submitted:1,nextDue:'2026-12-15T12:00Z',
agenda:[['reports','110'],['term','DN'],['office','Concertation des coordinations'],['decision','Valider le calendrier des formations'],['announcement','Réunion mensuelle'],['institutional','20']].map(([kind,title],i)=>({day:'2026-12-'+(15+i*3),kind,title,target:kind==='office'?id:null}))};
const task={id,title:'Valider le calendrier des formations',v:3,label:'Exemple A · CD · Nord',due:'2026-12-24',state:'submitted',mine:false,live:true,history:[{at:'2026-12-22T12:00Z',op:'submit',note:'Calendrier transmis pour validation.'}]};
const view=async(locale='fr',searchParams={month:'2026-12'},fn=page)=>html(await fn({params:{locale},searchParams}));
function check(label,value){assert.ok(value,label);n++;console.log('PASS',label)}
function form(p){const f=new FormData();for(const [k,v]of Object.entries({id,v:0,op:'assign',note:'Tâche fictive',due:'2027-01-15',...p}))f.set(k,v);return f}
(async()=>{
 Object.assign(process.env,{VERCEL_ENV:'production',VERCEL_GIT_COMMIT_REF:'v2/global-platform-preview',NEXT_PUBLIC_SUPABASE_URL:'https://qudimkxtwsckbggugvrn.supabase.co'});
 await assert.rejects(()=>view(),/404/);check('production',!calls.length);
 process.env.VERCEL_ENV='preview';process.env.VERCEL_GIT_COMMIT_REF='main';await assert.rejects(()=>view(),/404/);check('main',!calls.length);
 process.env.VERCEL_GIT_COMMIT_REF='v2/global-platform-preview';
 state='visitor';await assert.rejects(()=>view(),/fr\/login/);check('visitor',!calls.length);
 state='allowed';aal='aal1';check('MFA read',(await view()).includes('MFA'));
 await assert.rejects(()=>decide('fr',form({})),/error=1/);check('MFA write',!calls.length);
 aal='aal2';sub='other';check('identity',(await view()).includes('alert')&&!calls.length);sub='actor';
 for(role of ['administrator','member','coordinator','ambassador'])check('excluded '+role,(await view()).includes('alert')&&!calls.length);
 role='executive_management';dg=false;
 check('role alone denied',(await view()).includes('alert')&&!calls.some(x=>x[0]==='dc08p_command'));
 await assert.rejects(()=>view('fr',{},home),/dashboard\/executive/);dg=true;
 await assert.rejects(()=>view('fr',{},home),/dashboard\/command/);check('DG routing',true);
 check('country',(await view('fr',{country:id.slice(0,-1)+'0'})).includes('alert'));
 check('month',(await view('fr',{month:'2026-13'})).includes('alert'));
 for(const [k,v] of Object.entries({id:'bad',v:'bad',op:'unknown',note:'',due:'2030-02-30'}))check('invalid '+k,!parseDecision(form({[k]:v})));
 check('no self close',!actions({...task,mine:true},true).length);
 check('no self assignment by UI',!actions(task,false).length);
 check('start',actions({...task,mine:true,state:'assigned'},false)[0]==='start');
 check('resubmit',actions({...task,mine:true,state:'working'},false)[0]==='submit');
 check('revoked cancel only',actions({...task,live:false},true).join()==='cancel');
 check('archived',!actions({...task,state:'closed'},true).length);
 check('review',actions(task,true).join()==='close,return,cancel');
 const model=overview(sample,id,'2026-12');
 check('11 departments',model.list.length===11);
 check('totals',model.totals.approved===1045&&model.totals.goal===11000&&model.totals.queue===66);
 check('no double count',model.totals.expected===110&&model.totals.received===95);
 check('overdue only',model.notices.find(([i])=>i===55)[1]===6);
 for(const patch of [{overdue:20},{received:-1},{ambReceived:31},{late:96}]){
  assert.throws(()=>overview({...sample,reports:{...sample.reports,...patch}},id,'2026-12'));check('inconsistent totals rejected',true)
 }
 for(const lang of ['fr','en','es']){
  const screen=await view(lang),inbox=await view(lang,{},decisions);
  check(lang+' title',screen.includes(words[lang][0]));
  check(lang+' map',screen.includes('Nord-Est')&&screen.includes('<svg'));
  check(lang+' document',screen.includes('office?state=approved')&&screen.includes('office?doc='+id));
  check(lang+' ambassador',screen.includes('position=AMB'));
  check(lang+' decision',inbox.includes('value="close"')&&inbox.includes('value="return"'));
  if(process.env.P_VIEW&&lang==='fr')fs.writeFileSync(process.env.P_VIEW,JSON.stringify({screen,inbox,sample,rows:model.list}));
 }
 const original=sample.reports;
 sample.reports=Object.fromEntries(Object.keys(original).map(k=>[k,0]));
 check('no fabricated rate',(await view()).includes(words.fr[10]));sample.reports=original;
 fail=true;check('fail closed',(await view()).includes('alert'));await assert.rejects(()=>decide('fr',form({})),/error=1/);fail=false;
 await assert.rejects(()=>decide('fr',form({})),/saved=1/);check('assign RPC',calls.at(-1)[0]==='dc08p_act');
 console.log('TOTAL',n,'PASS')
})().catch(e=>{console.error(e);process.exitCode=1})

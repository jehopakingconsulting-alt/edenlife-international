const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict'),React=require('react'),html=require('react-dom/server').renderToStaticMarkup;
const id='12345678-1234-4321-8765-123456789abc';
const row={badge:id,serial:'ELI-123456789ABC',full_name:'Personne fictive',area:'national',position_code:'DN',title_fr:'Direction nationale',country:'Haïti',territory:'',starts:'2026-01-01',ends:'2090-01-01',own:true,can_open:true,can_renew:false,renewals:0};

let sub='actor',aal='aal2',state='allowed',calls=[],records=[row],fail=false,n=0;
const db={auth:{getClaims:async()=>({data:{claims:{aal,sub}}})},rpc:async(name,args)=>{
 calls.push([name,args]);if(fail)return {error:true};
 return {data:name==='dc08n_directory'?[row]:name==='dc08o_read'?{items:records,counts:{signed:records.length}}:id}
}};
const mocks={'@/lib/portal/server':{getPortalContext:async()=>({state,userId:'actor',supabase:db})},'next/cache':{revalidatePath:()=>{}},
 'next/navigation':{redirect:path=>{throw Error(path)},notFound:()=>{throw Error('404')}},
 'next/link':({prefetch,...props})=>React.createElement('a',props),'next/image':({unoptimized,...props})=>React.createElement('img',props),'@/components/MfaPanel':()=>React.createElement('p',null,'MFA'),
 '@/lib/vendor/QRCode':require('../src/lib/vendor/QRCode')};
function load(file){
 const out={};
 new Function('exports','require',ts.transpileModule(fs.readFileSync('src/'+file,'utf8'),{compilerOptions:{esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(out,k=>mocks[k]||require(k));
 return out;
}
for(const mod of ['access','dc08d-model','dc08h','dc08m','dc08o','dc09a','countries'])mocks['@/lib/portal/'+mod]=mocks['./'+mod]=load('lib/portal/'+mod+'.ts');
mocks['@/components/CountryPicker']=()=>null;
const base='app/[locale]/dashboard/office/';
const {write}=mocks['./actions']=load(base+'actions.ts');
mocks['./Print']=load(base+'Print.tsx');
const Paper=(mocks['./Paper']=load(base+'Paper.tsx')).default;
const page=load(base+'page.tsx').default;
const {kinds,verification,input,labels}=mocks['./dc08o'];
const view=async(locale='fr',searchParams={})=>html(await page({params:{locale},searchParams}));
function check(label,value){assert.ok(value,label);n++;console.log('PASS',label)}
function data(fields){const f=new FormData();for(const [k,v] of Object.entries({doc:id,version:'1',op:'create',kind:'NOM',badge:id,body:'Dossier de test',subject:'Formation',...fields}))f.set(k,v);return f}
const sample={id,kind:'NOM',lang:'fr',version:4,reference:'ELI-PRE-2026-NOM-000001',holder:'Exemple A',serial:'ELI-EXEMPLE-01',post:'CD · Coordination départementale',area:'Haïti / Nord-Est',since_date:'2026-12-29',subject:'Coordination des activités',body:'Document de démonstration uniquement.',event_at:null,place:'',state:'signed',rights:['read','active'],signer_name:'Direction fictive',signed_at:'2026-12-29T12:00:00Z',history:null};
const codes=[];
(async()=>{
 Object.assign(process.env,{VERCEL_ENV:'production',VERCEL_GIT_COMMIT_REF:'v2/global-platform-preview',NEXT_PUBLIC_SUPABASE_URL:'https://qudimkxtwsckbggugvrn.supabase.co'});
 await assert.rejects(()=>view(),/404/);check('production',!calls.length);
 process.env.VERCEL_ENV='preview';process.env.VERCEL_GIT_COMMIT_REF='main';await assert.rejects(()=>view(),/404/);check('main',!calls.length);
 process.env.VERCEL_GIT_COMMIT_REF='v2/global-platform-preview';
 state='visitor';await assert.rejects(()=>view(),/fr\/login/);check('visitor',!calls.length);
 state='allowed';aal='aal1';check('MFA read',(await view()).includes('MFA'));
 await assert.rejects(()=>write('fr',data({})),/error=1/);check('MFA write',!calls.length);
 aal='aal2';sub='different';await assert.rejects(()=>write('fr',data({})),/error=1/);check('wrong subject',!calls.length);sub='actor';
 await view('fr',{doc:'invalid'});check('invalid doc',!calls.length);
 for(const [k,f] of Object.entries({kind:{kind:'bad'},operation:{op:'bogus'},subject:{subject:' '},body:{body:'x'.repeat(6001)},mission:{kind:'MIS'},date:{event:'2027-02-29T12:00'},return:{op:'return'},withdraw:{op:'withdraw'},sign:{op:'sign'},version:{op:'approve',version:'0'},badge:{badge:'bad'}}))check(k+' refused',input(data(f),'fr')===null);
 check('sign confirmed',input(data({op:'sign',confirm:'yes'}),'fr').p_input.confirm==='yes');
 check('no injected reference',!('reference' in input(data({reference:'test'}),'fr').p_input));
 for(const state of ['draft','review','correction','approved','withdrawn'])check(state+' no QR',!verification({...sample,state}));
 check('inactive no QR',!verification({...sample,rights:['read']}));
 records=[sample];
 for(const lang of ['fr','en','es']){
  for(const kind of kinds){
    const paper=html(React.createElement(Paper,{d:{...sample,kind,lang,body:'Test <b>texte</b>'}}));
    check(lang+' '+kind,paper.includes(labels[lang].names[kinds.indexOf(kind)])&&paper.includes('&lt;b&gt;')&&paper.includes(labels[lang].preview))
  }
  const preset=await view(lang,{badge:id,template:'NOM'});
  check(lang+' appointment template',preset.includes(row.full_name)&&preset.includes(row.title_fr)&&preset.includes(mocks['./dc09a'].duty('DN',lang).slice(0,16)));
  const list=await view(lang),create=await view(lang,{badge:id});
  check(lang+' queue',list.includes(labels[lang].states[4])&&!list.includes(sample.body));
  check(lang+' new',create.includes('name="kind"')&&create.includes(row.serial));
  records=[{...sample,lang}];const paper=await view(lang,{doc:id}),url=verification(records[0]);
  check(lang+' QR',paper.includes(url)&&!url.includes(sample.holder)&&!url.includes(sample.serial));
  const side=Number(paper.match(/viewBox="0 0 (\d+)/)[1]),w=side*6,bytes=Buffer.alloc(w*w,255);
  for(const m of paper.matchAll(/M(\d+) (\d+)h1v1h-1z/g))for(let y=0;y<6;y++)bytes.fill(0,(6*Number(m[2])+y)*w+6*Number(m[1]),(6*Number(m[2])+y)*w+6*Number(m[1])+6);
  codes.push({url,w,bytes:bytes.toString('base64')});
 }
 fail=true;await assert.rejects(()=>write('fr',data({})),/error=1/);check('failed read',!(await view('fr',{doc:id})).includes(sample.body));fail=false;
 await assert.rejects(()=>write('fr',data({})),/saved=1/);check('create RPC',calls.at(-1)[0]==='dc08o_write');
 if(process.env.O_CODES)fs.writeFileSync(process.env.O_CODES,JSON.stringify(codes));
 console.log('TOTAL',n,'PASS')
})().catch(e=>{console.error(e);process.exitCode=1})

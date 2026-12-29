const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict'),React=require('react'),html=require('react-dom/server').renderToStaticMarkup;
let state='allowed',sub='actor',aal='aal2',fail=false,n=0,calls=[];
const id='12345678-1234-4321-8765-123456789abc',next='98765432-1234-4321-8765-123456789abc';
const db={auth:{getClaims:async()=>({data:{claims:{aal,sub}}})},rpc:async(name,args)=>{
 calls.push([name,args]);
 if(fail)return {error:true};
 return {data:name==='dc08m_ack'?true:[{access_code:'a'.repeat(64),expires_at:'2032-01-01'}]}
}};
const mocks={'@/lib/portal/server':{getPortalContext:async()=>({state,userId:'actor',supabase:db})},'next/cache':{revalidatePath:()=>{}}};
function load(file){
 const out={};
 new Function('exports','require',ts.transpileModule(fs.readFileSync('src/'+file,'utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(out,k=>mocks[k]||require(k));
 return out;
}
for(const mod of ['access','dc08d-model','dc08m'])mocks['@/lib/portal/'+mod]=load('lib/portal/'+mod+'.ts');
const base='app/[locale]/dashboard/governance/';
const {acknowledge,replaceMandate}=mocks['./mandateActions']=load(base+'mandateActions.ts');
const {Notices,Replacement}=load(base+'Identity.tsx');
function check(label,value){assert.ok(value,label);n++;console.log('PASS',label)}
const form=(fields={})=>{const data=new FormData();for(const [k,v] of Object.entries({id,next,kind:'seat',reason:'rotation',confirm:'yes',notice:id,...fields}))data.set(k,v);return data};
async function denied(label,fields){
 const count=calls.length;
 check(label,(await replaceMandate({},form(fields))).status==='denied'&&calls.length===count)
}
(async()=>{
 Object.assign(process.env,{VERCEL_ENV:'production',VERCEL_GIT_COMMIT_REF:'v2/global-platform-preview',NEXT_PUBLIC_SUPABASE_URL:'https://qudimkxtwsckbggugvrn.supabase.co'});
 await denied('production');process.env.VERCEL_ENV='preview';
 process.env.VERCEL_GIT_COMMIT_REF='main';await denied('main');process.env.VERCEL_GIT_COMMIT_REF='v2/global-platform-preview';
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;process.env.NEXT_PUBLIC_SUPABASE_URL='https://example.invalid';await denied('other database');process.env.NEXT_PUBLIC_SUPABASE_URL=url;
 state='visitor';await denied('visitor');state='allowed';sub='other';await denied('mismatched claims');sub='actor';
 aal='aal1';await denied('MFA absent');check('receipt requires MFA',await acknowledge('fr','',form())==='denied'&&!calls.length);aal='aal2';
 for(const [k,v] of Object.entries({reason:' ',confirm:'no',kind:'other',id:'bad',next:'bad'}))await denied(k,{[k]:v});
 await denied('long reason',{reason:'a'.repeat(501)});
 for(const end of ['2020-01-01','2035-02-30',''])await denied('term '+end,{kind:'office',end});
 check('territorial',(await replaceMandate({},form())).status==='ok'&&calls.at(-1)[1].p_end===null);
 check('institutional',(await replaceMandate({},form({kind:'office',end:'2099-01-01'}))).status==='ok'&&calls.at(-1)[1].p_institutional);
 check('receipt',await acknowledge('fr','',form())==='ok'&&calls.at(-1)[0]==='dc08m_ack');
 fail=true;check('RPC error',(await replaceMandate({},form())).status==='denied');check('receipt error',await acknowledge('fr','',form())==='denied');
 const rows=Array.from({length:26},(_,i)=>({id:String(i),event_kind:['issued','activated','ended','cancelled'][i%4],subject_id:next,territory:'Haïti · Nord-Est',position_code:'SDRH',recorded_at:'2026-12-29',acknowledged_at:i%2?'2026-12-30':null}));
 for(const locale of ['fr','en','es']){
  const view=register=>html(React.createElement(Notices,{locale,register,page:1,rows,user:id}));
  const mine=view(false),log=view(true),panel=html(React.createElement(Replacement,{locale,id,office:true}));
  check(locale+' 25 notices + next',(mine.match(/<article/g)||[]).length===25&&mine.includes('notices=2'));
  check(locale+' own receipt',mine.includes('name="notice"')&&!mine.includes(next));
  check(locale+' scoped register',!log.includes('name="notice"')&&log.includes(next));
  check(locale+' handover',panel.includes('name="confirm"')&&panel.includes('name="end"'));
  if(process.env.M_RENDER)fs.writeFileSync(process.env.M_RENDER+'/'+locale+'.html',mine+panel.replace('<details ','<details open '));
 }
 console.log('TOTAL',n,'PASS')
})().catch(e=>{console.error(e);process.exitCode=1})

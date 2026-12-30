const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict'),React=require('react'),html=require('react-dom/server').renderToStaticMarkup;
const id='12345678-1234-4321-8765-123456789abc';
const row={badge:id,serial:'ELI-123456789ABC',full_name:'Personne fictive',area:'national',position_code:'DN',title_fr:'Direction nationale',country:'Haïti',territory:'',starts:'2026-01-01',ends:'2090-01-01',own:true,can_open:true,can_renew:false,renewals:0};
const ticket='abcd1234-1234-4321-8765-123456789abc';let valid=true;
const photo='UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA';
let sub='actor',aal='aal2',state='allowed',calls=[],records=[row],fail=false,n=0;
const db={auth:{getClaims:async()=>({data:{claims:{aal,sub}}})},rpc:async(name,args)=>{
 calls.push([name,args]);if(fail)return {error:true};
 if(name==='dc09a_file')return {data:{ticket:valid?ticket:null,issues:1,dg:true,decisions:[1,2,1],reports:[{period:'2026-11-01',due:'2026-12-05',sent:null,late:true,state:'missing'}]}};
 if(name==='dc09a_verify')return {data:valid&&args.p_ticket===ticket?{name:row.full_name,serial:row.serial,title:row.title_fr,ends:row.ends}:null};
 return {data:name==='dc08n_directory'?records:name==='dc08n_file'?args.p_data?'ok':photo:true}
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
for(const mod of ['access','dc08d-model','dc08h','dc08m','dc08n','dc09a'])mocks['@/lib/portal/'+mod]=mocks['./'+mod]=load('lib/portal/'+mod+'.ts');
const base='app/[locale]/dashboard/personnel/';
const {attachment,renew}=mocks['./actions']=load(base+'actions.ts');
mocks['./Controls']=load(base+'Controls.tsx');
mocks['./People']=load(base+'People.tsx');
const page=load(base+'page.tsx').default;
const {status,tree,cardURL,deadline}=mocks['./dc08n'];
const view=async(locale='fr',searchParams={})=>html(await page({params:{locale},searchParams}));
function check(label,value){assert.ok(value,label);n++;console.log('PASS',label)}
const codes=[];
(async()=>{
 const now=Date.parse('2026-01-01');
 check('expired',status('2026-01-01',now)==='expired');
 check('30 days',status('2026-01-31',now)==='soon');
 check('31 days',status('2026-02-01',now)==='active');
 check('territorial',status(null,now)==='open');
 check('invalid date',!deadline('2026-01-01','2026-02-30'));
 check('no shortening',!deadline('2026-03-01','2026-01-01'));
 check('grouping',tree([row,{...row,territory:'Nord'},{...row,country:'Canada'}]).get('Haïti').size===2);
 Object.assign(process.env,{VERCEL_ENV:'production',VERCEL_GIT_COMMIT_REF:'v2/global-platform-preview',NEXT_PUBLIC_SUPABASE_URL:'https://qudimkxtwsckbggugvrn.supabase.co'});
 await assert.rejects(()=>view(),/404/);check('production blocked',!await attachment(id,0,null));
 process.env.VERCEL_ENV='preview';process.env.VERCEL_GIT_COMMIT_REF='main';await assert.rejects(()=>view(),/404/);check('main blocked',!calls.length);
 process.env.VERCEL_GIT_COMMIT_REF='v2/global-platform-preview';
 state='visitor';await assert.rejects(()=>view(),/fr\/login/);check('visitor blocked',!calls.length);
 state='allowed';aal='aal1';check('MFA required',(await view()).includes('MFA')&&!await attachment(id,0,null));
 aal='aal2';sub='wrong';check('identity mismatch',!(await view()).includes(row.serial)&&!calls.length);
 sub='actor';check('invalid badge',!(await view('fr',{badge:'bad'})).includes(row.serial)&&!calls.length);
 check('file limits',!await attachment(id,11,null)&&!await attachment(id,0,'UklGR'+'a'.repeat(90000))&&!calls.length);
 check('type check',!await attachment(id,2,'not an image')&&!calls.length);
 check('photo read',(await attachment(id,0,null)).startsWith('data:image/webp;'));
 check('document save',await attachment(id,1,photo)==='ok');
 const form=new FormData();form.set('badge',id);form.set('current',row.ends);form.set('end','2090-06-01');
 check('confirmation required',await renew('fr','',form)==='failed');
 form.set('confirm','yes');check('extension',await renew('fr','',form)==='ok'&&calls.at(-1)[1].p_current===row.ends);
 fail=true;check('failure closed',!await attachment(id,1,null)&&await renew('fr','',form)==='failed');fail=false;
 for(const locale of ['fr','en','es']){
  const list=await view(locale),card=await view(locale,{badge:id});
  check(locale+' directory',list.includes(row.serial)&&!list.includes(photo));
  const url=cardURL(locale,ticket);
  check(locale+' isolated ticket',!url.includes(id)&&url.includes('?verify='));
  const verify=await view(locale,{verify:ticket});
  check(locale+' minimal view',verify.includes(row.serial)&&!verify.includes(photo)&&!verify.includes('type="file"'));
  check(locale+' performance',card.includes('2026-11')&&card.includes('template=NOM'));
  check(locale+' QR reference',card.includes(url)&&!url.includes(row.serial)&&!url.includes('actor'));
  check(locale+' photo',card.includes(photo));
  check(locale+' print excluded',card.includes('print:hidden')&&card.includes('type="file"'));
  const side=Number(card.match(/viewBox="0 0 (\d+)/)[1]),w=side*6,bytes=Buffer.alloc(w*w,255);
  for(const m of card.matchAll(/M(\d+) (\d+)h1v1h-1z/g))for(let y=0;y<6;y++)bytes.fill(0,(6*Number(m[2])+y)*w+6*Number(m[1]),(6*Number(m[2])+y)*w+6*Number(m[1])+6);
  codes.push({url,w,bytes:bytes.toString('base64')})
 }
 valid=false;
 check('revoked verification',!(await view('fr',{verify:ticket})).includes(row.serial));
 const revoked=await view('fr',{badge:id});
 check('record remains without QR',revoked.includes(row.serial)&&!revoked.includes('?verify='));
 const {roles,duty}=mocks['./dc09a'];
 check('40 functions',roles.length===40&&roles.every(r=>['fr','en','es'].every(l=>duty(r.code,l).length>12)));
 records=[{...row,can_open:false,own:false}];const restricted=await view('fr',{badge:id});
 check('limited access',!restricted.includes(photo)&&!restricted.includes('type="file"'));
 records=[];check('inactive card',!(await view('fr',{badge:id})).includes(row.serial));
 if(process.env.N_CODES)fs.writeFileSync(process.env.N_CODES,JSON.stringify(codes));
 console.log('TOTAL',n,'PASS')
})().catch(e=>{console.error(e);process.exitCode=1})

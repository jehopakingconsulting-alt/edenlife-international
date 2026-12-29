const fs=require('node:fs'),ts=require('typescript'),React=require('react'),assert=require('node:assert/strict');
const render=require('react-dom/server').renderToStaticMarkup;
const mocks={
 '@/lib/supabase/client':{createClient:()=>{throw Error('offline')}},
 '@/lib/portal/media':{},'./CommunityBanners':{MobilePass:()=>React.createElement('span',null,'QR')},
 './PrivateFiles':{default:()=>React.createElement('span',null,'FILE')},
 'next/link':{default:'a'},'next/navigation':{redirect:url=>{throw Error(url)}},
 '@/components/PortalShell':{PortalNotice:()=>React.createElement('div',null,'LOCKED')},
 '@/lib/portal/server':{getPortalContext:async()=>ctx}
};
function load(file){
 const out={};new Function('exports','require',ts.transpileModule(fs.readFileSync('src/'+file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText)(out,key=>mocks[key]||require(key));
 return out;
}
const Center=load('components/MediaCenter.tsx').default;
mocks['@/components/MediaCenter']={default:Center};
mocks['@/lib/portal/access']=load('lib/portal/access.ts');
const Page=load('app/[locale]/dashboard/media/page.tsx').default;
let ctx;
(async()=>{
 for(const locale of ['fr','en','es']){
 const page=()=>Page({params:Promise.resolve({locale})});
 for(const [state,path] of [['visitor','login'],['mfa','security']]){
  ctx={state};await assert.rejects(page,new RegExp('/'+locale+'/'+path))
 }
 ctx={state:'blocked'}; assert.match(render(await page()),/LOCKED/);
 for(const role of mocks['@/lib/portal/access'].roles){
  ctx={state:'allowed',role,userId:'x'};
  const offline=render(await page());assert.match(offline,/FILE/);assert.doesNotMatch(offline,/QR|progress/);
  const initial={used:100,slots:1,code:'sample',items:[]};
  const ui=()=>render(React.createElement(Center,{locale,role,initial}));
  assert.equal(ui().includes('QR'),['member','ambassador'].includes(role));
  assert.equal(ui().includes('progress'),['administrator','executive_management'].includes(role));
  initial.items=[{id:'test',mine:true,state:'draft',version:0,files:[]}];
  assert.match(ui(),/FILE/);assert.match(ui(),/checkbox/);
  initial.items[0].state='pending';assert.doesNotMatch(ui(),/FILE|textarea/);
  if(['administrator','executive_management'].includes(role)){
    initial.items[0].mine=false;assert.match(ui(),/textarea/);assert.doesNotMatch(ui(),/FILE/)
  }
 }
 console.log('PASS',locale,'visitor/MFA/blocked + five role views, disabled storage and review');
 }
})().catch(e=>{console.error(e);process.exitCode=1});

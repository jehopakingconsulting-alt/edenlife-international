const assert=require("node:assert/strict"),React=require("react"),html=require("react-dom/server"),fs=require("fs"),ts=require("typescript");
const render=html.renderToStaticMarkup;
const mocks={"next/image":({unoptimized,fill,...props})=>React.createElement("img",props)};
function load(path){
 const out={};
 new Function('exports','require',ts.transpileModule(fs.readFileSync("src/"+path,"utf8"),{compilerOptions:{esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(out,k=>mocks[k]||require(k));
 return out;
}
let count=13,preview=true,fail=false,lang="fr",calls=0;
mocks["next-intl"]={useLocale:()=>lang,useTranslations:()=>key=>key};
mocks["next/navigation"]={notFound:()=>{throw Error("404")}};
mocks["@/lib/portal/access"]=load("lib/portal/access.ts");
mocks["@/lib/portal/dc08r"]=load("lib/portal/dc08r.ts");
mocks["@/lib/portal/dc08m"]={identityPreview:()=>preview};
mocks["./SocialLinks"]=load("components/SocialLinks.tsx");
mocks["./InstitutionNav"]=load("components/InstitutionNav.ts");
mocks["@/lib/supabase/server"]={createClient:async()=>({rpc:async(name,args)=>{
 calls++;assert.equal(name,"dc08r_feed");assert.equal(args.category,"news");
 return fail?{error:true}:{data:Array.from({length:count},(_,i)=>({id:"sample"+i,title:"ELI-"+i+"-title",body:"<b>sample</b>",country:"Haïti",department:"Nord",lang:"fr",reason:"private-text",release_at:"2026-12-29T12:00:00Z"}))};
}})};
mocks["./Pastoral"]=load("components/Pastoral.ts");
mocks["./Marathon"]=load("components/Marathon.ts");
const feed=load("components/NewsFeed.tsx").default,footer=load("components/Footer.tsx").Footer;
(async()=>{
 for(lang of ["fr","en","es"]){
  const foot=render(footer());
  for(const name of ["Facebook","TikTok","Instagram","X","LinkedIn","YouTube"])assert.ok(foot.includes(name));
  for(const link of ['https://www.tiktok.com/@edenlifeinternational', 'https://www.facebook.com/EdenlifeInternational/', 'https://www.instagram.com/edenlifeinternational/', 'https://x.com/EdenlifeM9718', 'https://www.linkedin.com/in/edenlife-international-8ba20a94/', 'https://www.youtube.com/@edenlifeglobalmedia'])assert.ok(foot.includes('href="'+link+'"'));
  assert.equal((foot.match(/aria-disabled="true"/g)||[]).length,0);
  assert.ok(!/dashboard|\/admin/.test(foot));
  const view=async opts=>render(await feed({locale:lang,...opts}));
  const a=await view({}),b=await view({full:true});
  assert.ok(a.includes("/"+lang+"/blog#news-sample0")&&!a.includes("ELI-3-title"));
  assert.ok(b.includes("ELI-11-title")&&!b.includes("ELI-12-title")&&b.includes("?page=2"));
  assert.ok(!b.includes("private-text")&&b.includes("&lt;b&gt;sample")&&b.includes("Nord"));
  await assert.rejects(view({page:-1}),/404/);
  fail=true;assert.ok((await view({})).includes('role="status"'));fail=false;
  for(count of [0,1,2,3,12]){
   const home=await view({});
   if(!count)for(const slug of ["canada-2027","assurance-pastorale"])assert.ok(home.includes("/"+lang+"/blog/"+slug));
   assert.equal((home.match(/<article /g)||[]).length,3);
   assert.equal((home.match(/id="focus-/g)||[]).length,Math.max(0,2-count));
   assert.ok(home.split("<article ")[3].includes("/"+lang+"/blog/marathon-avenir-2026"));
   assert.equal((home.match(/row-span-2/g)||[]).length,1);
   assert.ok(home.includes(({fr:"À la une",en:"In focus",es:"En portada"})[lang]));
  }
  count=13;
  const n=calls;preview=false;await view({});assert.equal(calls,n);preview=true;
  console.log("PASS",lang,"footer, public fields, page limits, escaped text, fallback, Preview guard");
 }
})().catch(e=>{console.error(e.message);process.exitCode=1})

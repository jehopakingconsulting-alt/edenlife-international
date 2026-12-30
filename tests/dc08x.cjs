const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript');
function compile(path,extra=''){
 const out={};
 new Function('exports','require',ts.transpileModule(fs.readFileSync(path,'utf8')+extra,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText)(out,id=>id==='@/lib/portal/countries'?catalog:require(id));
 return out;
}
const catalog=compile('src/lib/portal/countries.ts');
const {choices,fold,default:Picker}=compile('src/components/CountryPicker.tsx','\nexport {choices,fold};');
const render=require('react-dom/server').renderToStaticMarkup;
const sql=fs.readFileSync('supabase/migrations/20261230053000_dc08x_countries.sql','utf8');
for(const [iso,,fr] of catalog.countries)assert(sql.includes("('"+iso+"','"+fr.replaceAll("'","''")+"')"));
for(const locale of ['fr','en','es']){
 const list=choices(locale,undefined,true);
 assert.equal(list.length,249);
 assert.equal(new Set(list.map(o=>o.value)).size,249);
 for(const [q,code] of Object.entries({'haiti':'HT','canada':'CA','etats unis':'US','cote d ivoire':'CI','espana':'ES','DEU':'DE','mexico':'MX'}))
 assert(list.find(o=>o.iso===code).terms.some(t=>t.includes(fold(q))));
 assert.deepEqual(choices(locale,[{id:'only',name:'Haïti'}]).map(o=>o.value),['only']);
 assert.equal(choices(locale,[]).length,0);
 assert.match(render(require('react').createElement(Picker,{locale,initial:'CA',code:true})),/name="country" value="CA"/);
}
console.log('OK 249 ISO × 3 locales, SQL, aliases, permissions, SSR');

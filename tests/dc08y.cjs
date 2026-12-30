const fs=require("node:fs"),ts=require("typescript"),assert=require("node:assert/strict");
const React=require("react"), render=require("react-dom/server").renderToStaticMarkup;
const load=(path,imports={})=>{
 const out={};
 new Function("exports","require",ts.transpileModule(fs.readFileSync(path,"utf8"),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText)(out,id=>imports[id]??require(id));
 return out;
};
const base="src/app/[locale]/dashboard/territories/";
const model=load(base+"model.ts"),catalog=load("src/lib/portal/countries.ts");
const Directory=load(base+"Directory.tsx",{"./model":model,"@/lib/portal/countries":catalog,"./actions":{createArea:async()=>{}},"next/link":{default:"a"}}).default;
const units=["Québec","Mauricie","Trois-Rivières"].map((name,i)=>({name,id:String(i+1),level:i+1,kind:["province","region","municipality"][i],code:"TEST"+i,parent_id:i?String(i):null,slots:[9,5,3][i]}));
assert.equal(model.paths(units)[2].path,"Québec › Mauricie › Trois-Rivières");
assert.equal(model.fold(units[2].name),"troisrivieres");
assert.deepEqual(model.allowed("HT",1),[]);
assert.deepEqual(model.allowed("CA",4),[]);
for(const locale of ["fr","en","es"]){
 const show=(iso_code,manage)=>render(React.createElement(Directory,{country:{iso_code,id:"test"},locale,units,manage}));
 assert.match(show("CA",true),/name="confirmed"/);
 assert.doesNotMatch(show("CA",false),/<form/);
 assert.doesNotMatch(show("HT",true),/name="confirmed"/);
 assert.match(show("CA",true),/Mauricie › Trois-Rivières/);
}
console.log("PASS: tree, search, levels and 3-language read/write rendering");

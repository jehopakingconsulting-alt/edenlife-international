import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createRequire} from "node:module"
import ts from 'typescript'
import QR from '../src/lib/vendor/QRCode/index.js'
const require=createRequire(import.meta.url)
function load(name,extra=''){
 const src=readFileSync(name,'utf8')+extra
 const out={}
 new Function('exports','require',ts.transpileModule(src,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(out,key=>key.endsWith('.css')?{}:require(key))
 return out
}
const media=load('src/lib/portal/media.ts')
const {matrix,paths}=load('src/components/CommunityBanners.tsx','\nexport {matrix,paths};')
const list=[]
for(const locale of ['fr','en','es'])for(const path of paths){
 const url='https://edenlife-global-v2-preview-git-v2-global-platfo-d1a2c9-je-ho-pa.vercel.app/'+locale+'/'+path
 const {size,d}=matrix(QR,url)
 const w=size*6, pixels=Buffer.alloc(w*w,255)
 for(const m of d.matchAll(/M(\d+) (\d+)h1v1h-1z/g))for(let i=0;i<6;i++)pixels.fill(0,(Number(m[2])*6+i)*w+Number(m[1])*6,(Number(m[2])*6+i)*w+Number(m[1])*6+6)
 list.push({url,w,bytes:pixels.toString("base64")})
}
assert.equal(list.length,12)
writeFileSync(process.argv[2]||'codes.json',JSON.stringify(list))
let count=0
const check=(val,expected)=>{assert.equal(val,expected);count++}
for(const type of ['image/jpeg','image/webp','image/png']){check(media.allowedType(type,1e7),'image');check(media.allowedType(type,1e7+1),null)}
for(const type of ['video/mp4','video/webm']){check(media.allowedType(type,4e6),'video');check(media.allowedType(type,4e6+1),null)}
for(const type of ['image/svg+xml','application/pdf','text/html','video/quicktime'])check(media.allowedType(type,20),null)
const used=[]
for(const [k,n] of [['image',10],['video',4]]){
 for(let i=1;i<=n;i++){const slot=media.nextSlot(k,used);check(slot,k+i);used.push(slot)}
 check(media.nextSlot(k,used),null)
}
check(media.matches(Buffer.from('a fake image here'),'image/jpeg'),false)
check(media.matches(readFileSync('public/eden/pasteurs.webp'),'image/webp'),true)
check(media.allowedType('image/jpeg',0),null)
console.log('PASS',count,'media checks,',list.length,'QR matrices')

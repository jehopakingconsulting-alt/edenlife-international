// Run with Node 22.18+ or 24 via node --test tests/dc10.mjs. No external calls.
import {test} from "node:test";
import assert from "node:assert/strict";
import {POST} from "../src/app/api/newsletter/route.ts";
import {roles,accountDecision,portalPath,callbackPath} from "../src/lib/portal/access.ts";
const post=data=>POST(new Request("https://example.org/api/newsletter",{
 method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(data)
}));
const form={locale:"fr",email:"alice@example.org",consent:true};
test("Newsletter rejects incomplete requests",async()=>{
 for(const patch of [{consent:false},{website:"spam"},{locale:"de"},{email:"bad"}]){
  assert.equal((await post({...form,...patch})).status,400);
 }
});
test("No simulated confirmation when disabled, provider fails or request repeats",async t=>{
 delete process.env.ELI_BREVO_API_KEY;
 assert.equal((await post(form)).status,503);
 Object.assign(process.env,{ELI_BREVO_API_KEY:"test",ELI_NEWSLETTER_ORIGIN:"https://example.org"});
 let payload;
 t.mock.method(globalThis,"fetch",async (url,init)=>{
   payload=JSON.parse(init.body);
   return new Response(null,{status:payload.email==="fail@example.org"?503:201});
 });
 for(const [i,locale] of ["fr","en","es"].entries()){
   process.env["ELI_BREVO_LIST_"+locale.toUpperCase()]=String(1+i);
   process.env["ELI_BREVO_TEMPLATE_"+locale.toUpperCase()]=String(4+i);
   const input={...form,locale,email:locale+"@example.org"};
   assert.equal((await post(input)).status,202);
   assert.deepEqual(payload,{email:input.email,includeListIds:[1+i],templateId:4+i,redirectionUrl:"https://example.org/"+locale+"#newsletter"});
   assert.equal((await post(input)).status,429);
 }
 assert.equal((await post({...form,email:"fail@example.org"})).status,503);
});
test("Portal role decisions and localized return paths",()=>{
 assert.equal(accountDecision({userId:null}).state,"visitor");
 for(const role of roles){
  const input={role,status:"active",userId:"1",profileId:"1",accessUserId:"1"};
  assert.equal(accountDecision({...input,aal:"aal2"}).state,"allowed");
  assert.equal(accountDecision(input).state,role==="member"?"allowed":"mfa");
  for(const l of ["fr","es","en"]){
    assert.ok(portalPath(l,role).startsWith("/"+l+"/dashboard/"));
    assert.equal(callbackPath(l,"recovery"),"/"+l+"/reset-password");
  }
 }
});

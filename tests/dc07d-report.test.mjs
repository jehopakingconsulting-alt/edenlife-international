import test from "node:test";
import assert from "node:assert/strict";
import {reportActions,transitionInput} from "../src/lib/portal/dc07.ts";
const roles=["member","ambassador","coordinator","administrator","executive_management"];
for(const role of roles)for(const status of ["draft","submitted","reviewed","approved","correction_requested","rejected","unknown"])for(const own of [true,false]){
 test(`DC07D ${role} ${status} own=${own}`,()=>{
 const expected=role==="ambassador"&&own&&["draft","correction_requested"].includes(status)?["submitted"]:role==="coordinator"&&!own&&status==="submitted"?["reviewed","correction_requested"]:role==="executive_management"&&!own&&status==="reviewed"?["approved","correction_requested","rejected"]:[];
 assert.deepEqual(reportActions(role,status,own),expected);
 });
}
const base={id:"00000000-0000-4000-8000-000000007001",expected:"reviewed",next:"rejected",version:"7",reason:"  decision  "};
const form=obj=>{const f=new FormData();Object.entries(obj).forEach(([k,v])=>f.set(k,v));return f;};
test("reason normalized",()=>assert.equal(transitionInput(form(base)).reason,"decision"));
for(const data of [{reason:" "},{reason:"a".repeat(1001)},{version:"-1"},{version:"01"},{version:"1e2"},{version:"2147483647"},{id:"bad"},{title:"unexpected"},{expected:"__proto__"},{next:"draft"},{expected:"rejected"}]){
 test("invalid "+JSON.stringify(data).slice(0,50),()=>assert.equal(transitionInput(form({...base,...data})),null));
}
test("resubmission content required",()=>assert.equal(transitionInput(form({id:base.id,expected:"correction_requested",next:"submitted",version:"2",title:"",body:"new"})),null));
test("resubmission content accepted",()=>assert.equal(transitionInput(form({id:base.id,expected:"correction_requested",next:"submitted",version:"2",title:"Corrected",body:"new"})).body,"new"));

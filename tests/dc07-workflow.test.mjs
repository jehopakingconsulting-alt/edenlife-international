import test from "node:test";
import assert from "node:assert/strict";
import {nextReportStatus,accessRequestInput,uuid} from "../src/lib/portal/dc07.ts";
const roles=["member","ambassador","coordinator","administrator","executive_management"];
for(const role of roles)for(const status of ["draft","submitted","reviewed","approved","unknown"])for(const own of [true,false]){
 test(`transition ${role} ${status} own=${own}`,()=>{
  const expected=role==="ambassador"&&status==="draft"&&own?"submitted":role==="coordinator"&&status==="submitted"&&!own?"reviewed":role==="executive_management"&&status==="reviewed"&&!own?"approved":null;
  assert.equal(nextReportStatus(role,status,own),expected);
 });
}
const id="00000000-0000-4000-8000-000000007001";
const valid={project:id,target:"00000000-0000-4000-8000-000000007002",role:"ambassador",reason:"  review  "};
const make=(obj)=>{const f=new FormData();Object.entries(obj).forEach(([k,v])=>f.set(k,v));return f;};
test("valid request normalized",()=>assert.deepEqual(accessRequestInput(make(valid)),{...valid,reason:"review"}));
for(const bad of [{project:"../../"},{target:"other"},{role:"administrator"},{role:"executive_management"},{reason:" "},{reason:"a".repeat(1001)}]){
 test("invalid request "+Object.keys(bad)[0]+" "+String(Object.values(bad)[0]).slice(0,20),()=>assert.equal(accessRequestInput(make({...valid,...bad})),null));
}
test("uuid guard",()=>{assert.equal(uuid(id),true);assert.equal(uuid(null),false);assert.equal(uuid("x"),false);});

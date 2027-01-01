import test from "node:test";
import assert from "node:assert/strict";
import {accountDecision,roles,spaceByRole,portalPath,canOpenSpace} from "../src/lib/portal/access.ts";

const member={userId:"sample",profileId:"sample",accessUserId:"sample",role:"member",status:"active"};
test("A missing or inactive profile and a missing role show a notice",()=>{
 for(const change of [{profileId:null},{accessUserId:null},{role:null},{status:"pending"},{status:"inactive"}]){
  assert.equal(accountDecision({...member,...change}).state,"blocked");
 }
});
test("Each approved role has one distinct localized destination",()=>{
 const expected=["member","ambassador","coordinator","administrator","executive"];
 assert.equal(roles.length,expected.length);
 for(const [i,role] of roles.entries()){
   assert.equal(spaceByRole[role],expected[i]);
   for(const l of ["fr","en","es"])assert.equal(portalPath(l,role),"/"+l+"/dashboard/"+expected[i]);
   assert.deepEqual(expected.filter(s=>canOpenSpace(role,s)),[expected[i]]);
 }
});

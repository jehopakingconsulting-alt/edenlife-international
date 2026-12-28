import test from "node:test";
import assert from "node:assert/strict";
import { roles, accountDecision, canOpenSpace, spaceByRole, portalPath, callbackPath, localeOf } from "../src/lib/portal/access.ts";

const userId="fixture-user";
const fixture={userId,profileId:userId,accessUserId:userId,status:"active",role:"member",aal:"aal1"};
test("unauthenticated visitor remains public",()=>assert.deepEqual(accountDecision({userId:null}),{state:"visitor"}));
for(const role of roles){
 test(role+" active and verified",()=>assert.deepEqual(accountDecision({...fixture,role,aal:"aal2"}),{state:"allowed",role}));
 test(role+" MFA requirement",()=>assert.deepEqual(accountDecision({...fixture,role}),role==="member"?{state:"allowed",role}:{state:"mfa"}));
 for(const target of Object.values(spaceByRole)){
   test(role+" may open only its own space: "+target,()=>assert.equal(canOpenSpace(role,target),target===spaceByRole[role]));
 }
 for(const status of ["inactive","suspended",null]){
   test(role+" denied when account is "+status,()=>assert.deepEqual(accountDecision({...fixture,role,status,aal:"aal2"}),{state:"blocked"}));
 }
}
for(const overrides of [{role:"owner"},{role:null},{profileId:"other"},{accessUserId:"other"},{accessUserId:null},{profileId:null}]){
 test("denies missing or inconsistent account data: "+JSON.stringify(overrides),()=>assert.deepEqual(accountDecision({...fixture,...overrides,aal:"aal2"}),{state:"blocked"}));
}
for(const locale of ["fr","en","es"]){
 test("localized role and recovery routes: "+locale,()=>{
   for(const role of roles)assert.equal(portalPath(locale,role),"/"+locale+"/dashboard/"+spaceByRole[role]);
   assert.equal(callbackPath(locale,"recovery"),"/"+locale+"/reset-password");
   assert.equal(callbackPath(locale,null),"/"+locale+"/dashboard");
 });
}
test("invalid locale falls back to French",()=>assert.equal(localeOf("invalid"),"fr"));
test("unknown callback purpose returns to institutional dashboard",()=>assert.equal(callbackPath("en","unknown"),"/en/dashboard"));

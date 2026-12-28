import test from "node:test";
import assert from "node:assert/strict";
import { profileInput,draftInput } from "../src/lib/portal/validation.ts";
function form(values){const f=new FormData();for(const [k,v] of Object.entries(values))f.append(k,v);return f;}
test("profile edits allow only approved profile fields",()=>{
 const result=profileInput(form({first_name:"  Anne ",last_name:"Pierre",phone:"",city:"Montréal",country:"Canada",role:"administrator",status:"active",points:"999",id:"other"}));
 assert.deepEqual(result,{first_name:"Anne",last_name:"Pierre",phone:"",city:"Montréal",country:"Canada"});
});
test("empty mandatory profile names are not accepted",()=>assert.equal(profileInput(form({first_name:" ",last_name:"Pierre",phone:"",city:"",country:""})),null));
test("long profile fields are not accepted",()=>assert.equal(profileInput(form({first_name:"A".repeat(81),last_name:"Pierre",phone:"",city:"",country:""})),null));
const project_id="00000000-0000-4000-8000-000000000010";
test("draft input excludes identity and status fields",()=>assert.deepEqual(draftInput(form({project_id,title:" Test ",body:" Draft ",author_id:"other",status:"approved"})),{project_id,title:"Test",body:"Draft"}));
test("invalid project identifier is rejected",()=>assert.equal(draftInput(form({project_id:"not-a-uuid",title:"Test",body:"Draft"})),null));
test("empty or overlong draft body is rejected",()=>{assert.equal(draftInput(form({project_id,title:"Test",body:" " })),null);assert.equal(draftInput(form({project_id,title:"Test",body:"x".repeat(10001)})),null);});

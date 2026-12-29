import type { Role } from "./access";
export const uuid = (value: unknown): value is string => typeof value==="string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export function nextReportStatus(role: Role,status: string, own: boolean) {
 if(role==="ambassador" && own && status==="draft") return "submitted";
 if(role==="coordinator" && !own && status==="submitted") return "reviewed";
 if(role==="executive_management" && !own && status==="reviewed") return "approved";
 return null;
}
// Versioned DC-07D actions; legacy helper remains for old-client regression tests.
export function reportActions(role:Role,status:string,own:boolean):string[]{
 if(role==="ambassador"&&own&&(status==="draft"||status==="correction_requested"))return ["submitted"];
 if(role==="coordinator"&&!own&&status==="submitted")return ["reviewed","correction_requested"];
 if(role==="executive_management"&&!own&&status==="reviewed")return ["approved","correction_requested","rejected"];
 return [];
}
export function transitionInput(form:FormData){
 const id=form.get("id"),expected=form.get("expected"),next=form.get("next"),rawVersion=form.get("version");
 if(!uuid(id)||typeof expected!=="string"||typeof next!=="string"||typeof rawVersion!=="string"||!/^(0|[1-9][0-9]{0,9})$/.test(rawVersion))return null;
 const allowedPairs:Record<string,string[]>={draft:["submitted"],submitted:["reviewed","correction_requested"],reviewed:["approved","correction_requested","rejected"],correction_requested:["submitted"]};
 if(!Object.hasOwn(allowedPairs,expected)||!allowedPairs[expected].includes(next))return null;
 const version=Number(rawVersion);
 if(!Number.isSafeInteger(version)||version>2147483646)return null;
 const motivated=next==="correction_requested"||next==="rejected";
 const resubmission=expected==="correction_requested"&&next==="submitted";
 const field=(key:string,max:number,needed:boolean)=>{
  const value=form.get(key);
  if(!needed)return value===null?null:undefined;
  if(typeof value!=="string"||!value.trim()||value.trim().length>max)return undefined;
  return value.trim();
 };
 const reason=field("reason",1000,motivated),title=field("title",160,resubmission),body=field("body",10000,resubmission);
 if(reason===undefined||title===undefined||body===undefined)return null;
 return {id,expected,next,version,reason,title,body};
}
export const isReviewRole=(role:Role)=>role==="administrator"||role==="executive_management";
export function accessRequestInput(form:FormData){
 const project=form.get("project"), target=form.get("target"), role=form.get("role"), reason=form.get("reason");
 if(!uuid(project)||!uuid(target)||(role!=="member"&&role!=="ambassador")||typeof reason!=="string"||!reason.trim()||reason.trim().length>1000)return null;
 return {project,target,role,reason:reason.trim()};
}

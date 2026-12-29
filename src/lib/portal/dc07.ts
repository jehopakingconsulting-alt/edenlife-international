import type { Role } from "./access";
export const uuid = (value: unknown): value is string => typeof value==="string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export function nextReportStatus(role: Role,status: string, own: boolean) {
 if(role==="ambassador" && own && status==="draft") return "submitted";
 if(role==="coordinator" && !own && status==="submitted") return "reviewed";
 if(role==="executive_management" && !own && status==="reviewed") return "approved";
 return null;
}
export const isReviewRole=(role:Role)=>role==="administrator"||role==="executive_management";
export function accessRequestInput(form:FormData){
 const project=form.get("project"), target=form.get("target"), role=form.get("role"), reason=form.get("reason");
 if(!uuid(project)||!uuid(target)||(role!=="member"&&role!=="ambassador")||typeof reason!=="string"||!reason.trim()||reason.trim().length>1000)return null;
 return {project,target,role,reason:reason.trim()};
}

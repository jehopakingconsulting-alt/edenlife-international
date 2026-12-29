import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getPortalContext } from "./server";
import { isReviewRole } from "./dc07";
type Allowed=Extract<Awaited<ReturnType<typeof getPortalContext>>,{state:"allowed"}>;

export async function publicCatalog(){
 if(!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)return {events:[],courses:[],projects:[],error:true};
 try{
  const db=await createClient();
  const [events,courses,projects]=await Promise.all([
   db.from("events").select("id,title,date,location,price,max_spots,status").eq("published",true).eq("status","upcoming").gte("date",new Date().toISOString().slice(0,10)).order("date").limit(20),
   db.from("courses").select("id,title,level,hours").eq("published",true).order("title").limit(20),
   db.from("projects").select("id,title,status,location").eq("published",true).order("title").limit(20)
  ]);
  return {events:events.data??[],courses:courses.data??[],projects:projects.data??[],error:Boolean(events.error||courses.error||projects.error)};
 }catch{return {events:[],courses:[],projects:[],error:true};}
}
export async function memberActivities(ctx:Allowed){
 const [catalog,registrations,enrollments,certificates]=await Promise.all([
  publicCatalog(),
  ctx.supabase.from("event_registrations").select("event_id,status,events(title,date)").eq("user_id",ctx.userId).order("created_at",{ascending:false}).limit(50),
  ctx.supabase.from("enrollments").select("course_id,progress,completed,courses(title)").eq("user_id",ctx.userId).order("created_at",{ascending:false}).limit(50),
  ctx.supabase.from("certificates").select("title,cert_type,cert_number,issued_at").eq("user_id",ctx.userId).order("issued_at",{ascending:false}).limit(50)
 ]);
 return {catalog,registrations:registrations.data??[],enrollments:enrollments.data??[],certificates:certificates.data??[],error:Boolean(catalog.error||registrations.error||enrollments.error||certificates.error)};
}
export async function institutionalDetails(ctx:Allowed,ids:string[]){
 const empty={transitions:[],directory:[],requests:[],error:false};
 if(!ids.length)return empty;
 const events=await ctx.supabase.from("report_transitions").select("id,report_id,previous_status,next_status,created_at,version,reason,prior_title,prior_body").in("project_id",ids).order("created_at",{ascending:false}).order("version",{ascending:false,nullsFirst:false}).limit(50);
 if(!isReviewRole(ctx.role))return {...empty,transitions:events.data??[],error:Boolean(events.error)};
 // Bounded project list already derived from the caller's RLS-filtered assignments.
 const [directory,requests]=await Promise.all([
  Promise.all(ids.slice(0,10).map(async project=>({project,...await ctx.supabase.rpc("dc07_scope_directory",{p_project_id:project})}))),
  ctx.supabase.from("governance_requests").select("id,project_id,target_id,requested_role,observed_role,reason,status,created_at").in("project_id",ids).order("created_at",{ascending:false}).limit(50)
 ]);
 return {transitions:events.data??[],directory:directory.map(x=>({project:x.project,users:x.data??[]})),requests:requests.data??[],error:Boolean(events.error||requests.error||directory.some(x=>x.error))};
}

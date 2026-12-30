import type {getPortalContext} from "./server";
import {aggregate,validMonth,uuid,type Metrics} from "./dc08d-model";
type Context=Extract<Awaited<ReturnType<typeof getPortalContext>>,{state:"allowed"}>;
type Country={id:string;name:string};
type Assignment={is_active:boolean;scope:string};
type Result<T>={data:T|null;error:unknown};
export function period(month:unknown,now=new Date()){
 return validMonth(month)?month:now.toISOString().slice(0,7);
}
export async function priorities(ctx:Context,month:string,requested?:string){
 const db=ctx.supabase;
 const eligible=ctx.role==="administrator"||ctx.role==="executive_management";
 const base={month,moderator:eligible,partial:false,personal:true as const};
 const identity=await db.auth.getClaims().catch(()=>null);
 if(!identity||identity.error||identity.data?.claims.sub!==ctx.userId)return null;
 if(identity.data.claims.aal!=="aal2")return ctx.role==="member"?base:null;
 let partial=false;
 async function read<T>(task:()=>PromiseLike<Result<T>>):Promise<T|null>{
  try{const res=await task();if(!res.error&&res.data!=null)return res.data}catch{}
  partial=true;return null;
 }
 const [g,c,assignments,sources,media]=await Promise.all([
  read<{dg:boolean;countries:Country[];positions:unknown[]}>(()=>db.rpc("dc08e_context")),
  read<{allowed:boolean}>(()=>db.rpc("dc08d_context")),
  read<Assignment[]>(()=>db.rpc("dc08e_my_appointments")),
  read<unknown[]>(()=>db.rpc("dc08f_territorial_sources")),
  eligible&&process.env.EDENLIFE_DC08J==="enabled"&&process.env.VERCEL_ENV==="preview"&&
   process.env.VERCEL_GIT_COMMIT_REF==="v2/global-platform-preview"&&
   process.env.NEXT_PUBLIC_SUPABASE_URL==="https://qudimkxtwsckbggugvrn.supabase.co"?
   read<{items:{state:string;mine:boolean}[]}>(()=>db.rpc("dc08j")):null
 ]);
 const countries=(g?.countries??[]).filter(x=>uuid(x.id));
 const country=uuid(requested)?countries.find(x=>x.id===requested):countries.find(x=>x.name==="Haïti")??countries[0];
 if(requested&&requested!==country?.id)partial=true;
 const active=assignments?.filter(x=>x.is_active===true);
 const checkpoint=c?.allowed===true;
 const p_period=month+"-01";
 const [metrics,unread,pastors,offices]=await Promise.all([
  checkpoint?read<Metrics[]>(()=>db.rpc("dc08d_dashboard",{p_period,p_country:null,p_unit:null,p_position:null})):null,
  checkpoint?read<number>(async()=>{
   const {count,error}=await db.from("dc08d_notifications").select("id",{count:"exact",head:true}).is("read_at",null);
   return {data:count,error};
  }):null,
  country?read<{submitted:number;reviewed:number;approved:number;goal:number}[]>(()=>db.rpc("dc08e_pastor_metrics",{p_country:country.id})):null,
  active?.length||g?.dg||country?read<{status:string;late:boolean}[]>(()=>db.rpc("dc08f_dashboard",{p_period})):null
 ]);
 const totals=metrics?aggregate(metrics):null;
 const correction=offices?.filter(x=>x.status==="correction_requested").length;
 const waiting=pastors?.reduce((s,r)=>s+Number(r.submitted)+Number(r.reviewed),0);
 return {...base,personal:false as const,partial,checkpoint,totals,unread,countries,country,waiting,
  departments:pastors?.length,appointments:active?.length,correction,
  canManage:!!g?.positions?.length||!!active?.length||g?.dg===true,
  pilot:g?.dg===true||!!country,
  territorial:checkpoint||!!sources?.length,
  institutional:!!offices?.length||!!active?.length||g?.dg===true,
  pending:media?.items.filter(x=>!x.mine&&x.state==="pending").length};
}
export type Priorities=Awaited<ReturnType<typeof priorities>>;

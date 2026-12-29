export type Region={unit_id:string;unit_name:string;submitted:number;reviewed:number;approved:number;goal:number};
export type Report={unit_id:string;unit_name:string;expected:number;received:number;missing:number;late:number};
export type Office={country_id:string|null;scope:string;code:string;status:string;late:boolean;due_at:string};
export function overview(areas:Region[],reports:Report[],offices:Office[],country:string){
 const sum=(values:number[])=>values.reduce((a,b)=>a+Number(b),0);
 const selected=offices.filter(x=>x.country_id===country||x.country_id===null);
 const pending=selected.filter(x=>['missing','draft'].includes(x.status)&&x.late);
 const corrections=selected.filter(x=>x.status==='correction_requested');
 return {
  pending,corrections,expected:sum(reports.map(x=>x.expected)),received:sum(reports.map(x=>x.received)),
  missing:sum(reports.map(x=>x.missing)),late:sum(reports.map(x=>x.late)),
  approved:sum(areas.map(x=>x.approved)),goal:sum(areas.map(x=>x.goal)),
  queue:sum(areas.map(x=>Number(x.submitted)+Number(x.reviewed))),
  regions:areas.map(x=>({...x,waiting:Number(x.submitted)+Number(x.reviewed)}))
    .sort((a,b)=>b.waiting-a.waiting||a.unit_name.localeCompare(b.unit_name,'fr')),
  review:reports.filter(r=>Number(r.missing)>0||Number(r.late)>0).sort((a,b)=>b.missing-a.missing)
 };
}
export function pages(value:unknown){
 return typeof value==='string'&&/^[1-9]\d{0,3}$/.test(value)?Number(value):1
}

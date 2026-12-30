export type Unit={id:string;parent_id:string|null;name:string;code:string;level:number;kind:string;slots:number};
export const kinds=[
 ["department","province","state","territory","region"],
 ["region","district","county","municipality"],
 ["sector","municipality","district","locality"]
];
export function allowed(iso:string,level:number){
 return iso==="HT"&&level===1?[]:kinds[level-1]??[];
}
export function paths(units:Unit[]){
 const byId=new Map(units.map(u=>[u.id,u]));
 return units.map(u=>{
  const parent=u.parent_id?byId.get(u.parent_id):null;
  const top=parent?.parent_id?byId.get(parent.parent_id):null;
  return {...u,path:[top?.name,parent?.name,u.name].filter(Boolean).join(" › ")};
 });
}
export const fold=(s:string)=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");

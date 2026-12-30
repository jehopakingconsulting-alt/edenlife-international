import {uuid} from "./dc08d-model";
export type Staff={badge:string;serial:string;full_name:string;area:string;position_code:string;title_fr:string;country:string;territory:string;starts:string;ends:string|null;own:boolean;can_renew:boolean;can_open:boolean;renewals:number};
export function status(ends:string|null,now:number){
 if(!ends)return "open";
 const ms=Date.parse(ends)-now;
 return !(ms>0)?"expired":ms<=30*86400000?"soon":"active";
}
export function deadline(current:string,date:string){
 if(!/^20\d\d-\d\d-\d\d$/.test(date))return null;
 const next=new Date(date+"T23:59:59Z");
 return next.getTime()>Date.parse(current)&&next.toISOString().slice(0,10)===date?next.toISOString():null;
}
export function cardURL(locale:string,badge:string){
 if(!uuid(badge)||!["fr","en","es"].includes(locale))throw Error("Invalid badge");
 return "https://edenlife-global-v2-preview-git-v2-global-platfo-d1a2c9-je-ho-pa.vercel.app/"+locale+"/dashboard/personnel?verify="+badge;
}
export function tree(rows:Staff[]){
 const map=new Map<string,Map<string,Staff[]>>();
 for(const r of rows){
  if(!map.has(r.country))map.set(r.country,new Map());
  const areas=map.get(r.country)!;
  const key=r.territory||r.area;
  if(!areas.has(key))areas.set(key,[]);
  areas.get(key)!.push(r);
 }
 return map;
}

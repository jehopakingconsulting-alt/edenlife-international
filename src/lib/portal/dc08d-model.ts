export const keys = ["expected","received","missing","approved","transmitted","acknowledged","late","awaiting_review","awaiting_approval","correction_requested","rejected"] as const;
export type Metric = typeof keys[number];
export type Scope = {id:string;name:string;iso_code:string;can_manage:boolean};
export type Unit = {id:string;country_id:string;name:string;level:number;can_consolidate:boolean};
export type Context = {allowed:boolean;global_manage:boolean;countries:Scope[];units:Unit[]};
export type Metrics = {country_id:string;unit_id:string;position_code:string}&Record<Metric,number|string>;
export function aggregate(rows:Metrics[]) {
  return Object.fromEntries(keys.map(k=>[k,rows.reduce((sum,row)=>{
    const value=Number(row[k]);return sum+(Number.isSafeInteger(value)&&value>=0?value:0);
  },0)])) as Record<Metric,number>;
}
export function validMonth(value:unknown):value is string {
  return typeof value==="string"&&/^(20\d{2}|2100)-(0[1-9]|1[0-2])$/.test(value);
}
export function uuid(value:unknown):value is string {return typeof value==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value)}
export const positions=["CD","SDRH","RAFA","RDS","RPP","RCRP","RDP","RDD","RDL","CR","SR","RDC","TR","DR","ALS","PP","SS","AMB"];

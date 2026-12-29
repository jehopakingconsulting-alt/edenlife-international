import type {Report,Region} from "./dc08h";
export type Row={id:string;name:string;expected:number|null;received:number|null;late:number|null;missing:number|null;approved:number|null;goal:number|null;queue:number|null};
export const words={
 fr:["Suivi des coordinations","Territoire","Attendus","Reçus","Manquants","Retards","Réception","Sans retard","Admis","Objectif","En attente","Tous","À échéance dépassée","Rapports manquants","Demandes pastorales","Carte schématique · coordinations EDENLIFE","Sélectionnez un territoire pour consulter ses indicateurs.","Ouvrir le suivi","Situation au","Rapports mensuels","Collabo Pasteurs · situation actuelle","Aucun résultat","Les retards incluent les absences après échéance. Le taux sans retard inclut les obligations non échues. Un tiret indique une donnée indisponible ou un taux sans dénominateur.","Total visible","Document interne · indicateurs agrégés","Postes vacants","Invitations en cours","Mandats actifs","Décisions administratives · 20 dernières opérations","Aucune opération visible","Consulter les rapports","Voir les candidatures","Priorités","Données incomplètes","Vue nationale","Période","Exporter le périmètre autorisé","Réinitialiser","Courant"],
 en:["Coordination overview","Area","Expected","Received","Missing","Late","Receipt","Not late","Admitted","Target","Pending","All","Overdue","Missing reports","Pastor applications","Schematic map · EDENLIFE areas","Select an area to see its indicators.","Open details","As of","Monthly reports","Pastor network · current status","No results","Late includes missing reports past due. Not late includes obligations not yet due. Dashes mean missing data or no denominator.","Visible total","Internal document · aggregate indicators","Vacancies","Open invitations","Active mandates","Administrative decisions · latest 20","No visible events","Review reports","View applications","Priorities","Incomplete data","National view","Period","Export authorized scope","Reset","Current"],
 es:["Seguimiento de coordinaciones","Territorio","Previstos","Recibidos","Faltantes","Atrasados","Recepción","Sin retraso","Admitidos","Objetivo","Pendientes","Todos","Vencidos","Informes faltantes","Solicitudes pastorales","Mapa esquemático · áreas de EDENLIFE","Seleccione un territorio para consultar sus indicadores.","Abrir seguimiento","Al","Informes mensuales","Pastores colaboradores · estado actual","Sin resultados","Los atrasos incluyen faltantes vencidos. Sin retraso incluye obligaciones aún no vencidas. Un guion indica datos no disponibles o falta de denominador.","Total visible","Documento interno · indicadores agregados","Vacantes","Invitaciones abiertas","Mandatos activos","Decisiones administrativas · últimas 20","Sin operaciones visibles","Consultar informes","Ver solicitudes","Prioridades","Datos incompletos","Vista nacional","Período","Exportar ámbito autorizado","Restablecer","Actual"]
};
function count(v:unknown){
 if(typeof v!=="number"&&!(typeof v==="string"&&/^\d+$/.test(v)))throw Error("invalid count");
 const n=Number(v);if(!Number.isSafeInteger(n)||n<0)throw Error("invalid count");return n;
}
export function rows(reports:Report[],regions:Region[]){
 const all=new Map<string,Row>();
 function row(id:string,name:string){
  const x=all.get(id)??{id,name,expected:null,received:null,missing:null,late:null,approved:null,goal:null,queue:null};
  all.set(id,x);return x;
 }
 for(const r of reports){
  const x=row(r.unit_id,r.unit_name);
  if(x.expected!==null)throw Error("duplicate");
  x.expected=count(r.expected);x.received=count(r.received);x.missing=count(r.missing);x.late=count(r.late);
  if(x.received+x.missing!==x.expected||x.late>x.expected)throw Error("invalid totals");
 }
 for(const p of regions){
  const x=row(p.unit_id,p.unit_name);
  if(x.goal!==null)throw Error("duplicate");
  x.approved=count(p.approved);x.goal=count(p.goal);x.queue=count(p.submitted)+count(p.reviewed);
 }
 return [...all.values()].sort((a,b)=>(b.late??0)-(a.late??0)||(b.missing??0)-(a.missing??0)||(b.queue??0)-(a.queue??0)||a.name.localeCompare(b.name,"fr"));
}
export function total(list:Row[],name:string):Row{
 const sum=(field:Exclude<keyof Row,"id"|"name">)=>list.some(x=>x[field]!==null)?list.reduce((s,x)=>s+(x[field]??0),0):null;
 return {name,id:"",expected:sum("expected"),received:sum("received"),missing:sum("missing"),late:sum("late"),approved:sum("approved"),goal:sum("goal"),queue:sum("queue")};
}
export function rates(x:Row){
 const pct=(n:number|null)=>x.expected&&n!==null?Math.round(n*1000/x.expected)/1000:null;
 return [pct(x.received),pct(x.expected!==null&&x.late!==null?x.expected-x.late:null)];
}
export function selectRows(list:Row[],filter:number){
 return list.filter(x=>filter===0||[0,x.late,x.missing,x.queue][filter]);
}
export const decisions:Record<string,string[]>={
 delegate:["Délégation","Delegation","Delegación"],revoke_delegate:["Fin de délégation","Delegation revoked","Delegación revocada"],
 issue:["Invitation émise","Invitation issued","Invitación emitida"],activate:["Mandat activé","Mandate activated","Mandato activado"],
 revoke_invite:["Invitation révoquée","Invitation revoked","Invitación revocada"],revoke_mandate:["Mandat révoqué","Mandate revoked","Mandato revocado"]
};
export function alerts(rows:import("./dc08d-model").Metrics[]){
 return rows.map(row=>({row,counts:[row.late,row.correction_requested,row.awaiting_review,row.awaiting_approval,row.rejected].map(Number)}))
 .filter(x=>x.counts.some(n=>n>0)).sort((a,b)=>b.counts[0]-a.counts[0]||b.counts[1]-a.counts[1]||a.row.position_code.localeCompare(b.row.position_code));
}

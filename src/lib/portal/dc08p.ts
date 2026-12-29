import {uuid} from "./dc08d-model";
import {rows,total} from "./dc08l";
import type {Region,Report} from "./dc08h";
export type Task={id:string;title:string;label:string;due:string;v:number;state:"assigned"|"working"|"submitted"|"closed"|"cancelled";live:boolean;mine:boolean;history:{op:Operation;note:string|null;at:string}[]};
export type Summary={today:string;reports:{expected:number;received:number;late:number;overdue:number;ambExpected:number;ambReceived:number;corrections:number};offices:{expected:number;received:number;overdue:number};ambassadors:number;units:Report[];pastors:Region[];pending:number;invites:number;expiring:number;signatures:number;review:number;alerts:number;receipts:number;lateTasks:number;submitted:number;nextDue:string|null;agenda:{day:string;kind:"office"|"decision"|"announcement"|"term"|"reports"|"institutional";title:string;target:string|null}[]};
export const words={
 fr:["Centre de commandement","Direction générale","Espace personnel","Pays","Mois des rapports","Afficher","Rapports territoriaux reçus","Rapports des ambassadeurs","Rapports institutionnels","Collabo Pasteurs admis","Aucune obligation enregistrée","à remettre après échéance","reçus en retard","ambassadeurs actifs","Pays et instances internationales","Priorités et notifications","Décisions en retard","Documents à signer","Documents à valider","Résultats à contrôler","Rapports à corriger","Candidatures pastorales à examiner","Nominations en attente","Invitations territoriales","Mandats à échéance sous 30 jours","Notifications CHECKPOINT","Avis personnels à confirmer","Aucune alerte dans les catégories suivies.","Calendrier institutionnel","Aucune échéance pour ce mois.","Données indisponibles ou accès refusé.","Décisions","Archives","Attribuer une décision","Résultat attendu","Échéance UTC","Compte rendu ou motif","Mandat inactif","Aucune décision dans cette vue.","Historique","Action enregistrée","Opération refusée. Vérifiez la version et vos droits.","Tous pays · situation actuelle","Sélection mensuelle","Les rapports suivent le filtre du pays. Les autres événements couvrent toutes les instances.","100 premiers événements affichés","Aucune donnée","Prochaine échéance des rapports manquants","Ouvrir l’annuaire","Rapports institutionnels en retard","Voir les décisions en cours","Mois courant","Gouvernance","Objectif","Les ambassadeurs sont inclus dans le total territorial.","Rapports territoriaux en retard","Contrôle des résultats"],
 en:["Command center","Executive management","My workspace","Country","Reporting month","Apply","Territorial reports received","Ambassador reports","Institutional reports","Approved Collabo Pastors","No obligations recorded","outstanding past due","received late","active ambassadors","Country and international bodies","Priorities and notifications","Overdue decisions","Documents to sign","Documents to review","Results to verify","Reports requiring correction","Pastor applications to review","Pending appointments","Territorial invitations","Appointments ending within 30 days","CHECKPOINT notifications","Personal notices to acknowledge","No alerts in the tracked categories.","Institutional calendar","No events for this month.","Data unavailable or access denied.","Decisions","Archives","Assign a decision","Expected result","Due date UTC","Outcome or reason","Inactive appointment","No decisions in this view.","History","Action saved","Request denied. Check version and permissions.","All countries · current status","Selected month","Reports follow the country filter. Other events cover all bodies.","First 100 events shown","No data","Next deadline for missing reports","Open directory","Overdue institutional reports","View open decisions","Current month","Governance","Target","Ambassadors are included in territorial totals.","Overdue territorial reports","Review outcomes"],
 es:["Centro de mando","Dirección general","Mi espacio","País","Mes de informes","Aplicar","Informes territoriales recibidos","Informes de embajadores","Informes institucionales","Pastores colaboradores admitidos","Sin obligaciones registradas","pendientes vencidos","recibidos tarde","embajadores activos","País e instancias internacionales","Prioridades y notificaciones","Decisiones vencidas","Documentos por firmar","Documentos por validar","Resultados por verificar","Informes por corregir","Solicitudes pastorales por revisar","Nombramientos pendientes","Invitaciones territoriales","Mandatos que vencen en 30 días","Notificaciones CHECKPOINT","Avisos personales por confirmar","Sin alertas en las categorías supervisadas.","Calendario institucional","Sin eventos este mes.","Datos no disponibles o acceso denegado.","Decisiones","Archivo","Asignar una decisión","Resultado esperado","Vencimiento UTC","Resultado o motivo","Mandato inactivo","Sin decisiones en esta vista.","Historial","Acción registrada","Solicitud denegada. Verifique la versión y sus permisos.","Todos los países · estado actual","Mes seleccionado","Los informes siguen el filtro por país. Los demás eventos cubren todas las instancias.","Primeros 100 eventos","Sin datos","Próximo vencimiento de informes pendientes","Abrir directorio","Informes institucionales vencidos","Ver decisiones abiertas","Mes actual","Gobernanza","Objetivo","Los embajadores están incluidos en el total territorial.","Informes territoriales vencidos","Control de resultados"]
};
export const ops={
 fr:{assign:"Attribuer",start:"Prendre en charge",submit:"Soumettre le résultat",return:"Demander une correction",close:"Valider et clôturer",cancel:"Annuler la décision"},
 en:{assign:"Assign",start:"Start",submit:"Submit outcome",return:"Request changes",close:"Approve and close",cancel:"Cancel decision"},
 es:{assign:"Asignar",start:"Iniciar",submit:"Entregar resultado",return:"Solicitar corrección",close:"Aprobar y cerrar",cancel:"Cancelar decisión"}
};
export type Operation=keyof typeof ops.fr;
export const states={
 fr:{assigned:"Attribuée",working:"En cours",submitted:"À contrôler",closed:"Clôturée",cancelled:"Annulée"},
 en:{assigned:"Assigned",working:"In progress",submitted:"For review",closed:"Closed",cancelled:"Cancelled"},
 es:{assigned:"Asignada",working:"En curso",submitted:"Por revisar",closed:"Cerrada",cancelled:"Cancelada"}
};
export const events={
 fr:{office:"Document",decision:"Décision",announcement:"Annonce",term:"Fin de mandat",reports:"Rapports territoriaux",institutional:"Rapports institutionnels"},
 en:{office:"Document",decision:"Decision",announcement:"Announcement",term:"Term ends",reports:"Territorial reports",institutional:"Institutional reports"},
 es:{office:"Documento",decision:"Decisión",announcement:"Anuncio",term:"Fin del mandato",reports:"Informes territoriales",institutional:"Informes institucionales"}
};
export function actions(t:Task,dg:boolean):Operation[]{
 if(t.state==="closed"||t.state==="cancelled")return [];
 if(t.mine)return !t.live?[]:t.state==="assigned"?["start"]:t.state==="working"?["submit"]:[];
 if(!dg)return [];
 return t.live&&t.state==="submitted"?["close","return","cancel"]:["cancel"];
}
export function parseDecision(f:FormData){
 const op=String(f.get("op")),id=f.get("id"),v=String(f.get("v")??""),note=String(f.get("note")??"").trim(),due=String(f.get("due")??"");
 if(!Object.hasOwn(ops.fr,op)||!uuid(id)||!/^\d{1,9}$/.test(v)||((Number(v)===0)!==(op==="assign")))return null;
 if((op!=="start"&&note.length<5)||note.length>(op==="assign"?220:1000))return null;
 if(op==="assign"&&(!/^20\d\d-\d\d-\d\d$/.test(due)||!Number.isFinite(Date.parse(due))||new Date(due).toISOString().slice(0,10)!==due))return null;
 return {p_op:op,p_id:id,p_version:Number(v),p_text:note,p_due:op==="assign"?due:null};
}
export function overview(x:Summary,country:string,month:string){
 const r=x.reports,o=x.offices,list=rows(x.units,x.pastors),totals=total(list,"");
 const scope="?"+new URLSearchParams({country,month});
 const notices:[number,number,string][]=[
 [16,x.lateTasks,"decisions"],[55,r.overdue,"checkpoint"+scope],[49,o.overdue,"institutional-reports?month="+month],
 [17,x.signatures,"office?state=approved"],[18,x.review,"office?state=review"],[19,x.submitted,"decisions"],
 [20,r.corrections,"checkpoint"+scope],[21,totals.queue??0,"governance"+scope+"#pastors"],[22,x.pending,"governance"],[23,x.invites,"pilotage"+scope],
 [24,x.expiring,"personnel"],[25,x.alerts,"checkpoint"+scope],[26,x.receipts,"governance#identity"]];
 const valid=(n:number)=>Number.isSafeInteger(n)&&n>=0;
 if(![...Object.values(r),...Object.values(o),x.ambassadors,...notices.map(n=>n[1])].every(valid)||
 r.received+r.overdue>r.expected||r.late>r.received||r.ambReceived>r.ambExpected||r.ambExpected>r.expected||r.ambReceived>r.received||
 o.received+o.overdue>o.expected||!Array.isArray(x.agenda)||!/^\d{4}-\d\d-\d\d$/.test(x.today))throw Error("Invalid summary");
 return {list,totals,scope,notices:notices.filter(n=>n[1]>0)};
}

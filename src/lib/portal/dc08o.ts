import type {Locale} from "./access";
import {uuid} from "./dc08d-model";
export const kinds=["NOM","CER","ATT","MIS","CON","INV","PV"] as const;
export const states=["all","draft","review","correction","approved","signed","withdrawn"];
export type Kind=typeof kinds[number];
export type DocumentRow={
 id:string;version:number;lang:Locale;kind:Kind;state:string;rights:string[];reference:string|null;
 subject:string;body:string;event_at:string|null;place:string;holder:string;area:string;post:string;
 serial:string;since_date:string;signer_name:string|null;signed_at:string|null;reason:string|null;
 history:{op:string;at:string;v:number;note:string|null}[]|null;
};
export const labels={
 fr:{
 title:"Secrétariat général",back:"Gouvernance",new:"Préparer un document",choose:"Choisir un titulaire dans l’annuaire",empty:"Aucun document accessible.",error:"Document indisponible ou action refusée. Vérifiez vos droits et la version.",saved:"Opération enregistrée.",subject:"Objet",body:"Contenu et précisions",place:"Lieu",date:"Date et heure UTC",event:"Lieu et date obligatoires pour les missions, convocations, invitations et procès-verbaux.",log:"Historique des décisions",note:"Motif obligatoire",confirm:"Je confirme cette signature interne en Preview.",print:"Imprimer ou enregistrer en PDF",verify:"Vérifier le registre",inactive:"Mandat inactif",preview:"PREVIEW • SANS VALEUR OFFICIELLE",signed:"Signature interne",unsigned:"NON SIGNÉ",since:"En fonction depuis le",hint:"Validation par une autre personne habilitée, puis signature interne par la Direction générale.",type:"Type de document",
 names:["Lettre de nomination","Certificat de fonction","Attestation de fonction","Ordre de mission","Convocation","Invitation officielle","Procès-verbal"],
 intro:["Le registre des mandats fait état de la nomination de","Le présent certificat confirme la fonction exercée par","La présente attestation porte sur le mandat de","La mission décrite ci-dessous est confiée à","La présente convocation est adressée à","EDENLIFE International invite","Le présent procès-verbal consigne les travaux de la réunion concernant"],
 states:["Tous","Brouillons","À valider","À corriger","À signer","Signés","Retirés"],
 ops:{create:"Créer le brouillon",edit:"Enregistrer les corrections",submit:"Soumettre à validation",approve:"Valider",return:"Retourner pour correction",sign:"Signer en interne",withdraw:"Retirer du registre actif"}
 },
 en:{
 title:"General Secretariat",back:"Governance",new:"Prepare a document",choose:"Select a holder in the directory",empty:"No accessible documents.",error:"Document unavailable or action denied. Check permissions and version.",saved:"Action saved.",subject:"Subject",body:"Content and details",place:"Location",date:"Date and time UTC",event:"Location and date are required for missions, meeting notices, invitations and minutes.",log:"Decision history",note:"Reason required",confirm:"I confirm this internal Preview signature.",print:"Print or save as PDF",verify:"Check register",inactive:"Inactive appointment",preview:"PREVIEW • NO OFFICIAL VALIDITY",signed:"Internal signature",unsigned:"UNSIGNED",since:"In office since",hint:"Review by another authorized person, then internal signature by executive management.",type:"Document type",
 names:["Appointment letter","Certificate of office","Statement of service","Mission order","Meeting notice","Official invitation","Meeting minutes"],
 intro:["The register records the appointment of","This certificate confirms the position held by","This statement concerns the appointment of","The following mission is assigned to","This meeting notice is addressed to","EDENLIFE International invites","These minutes record the proceedings of the meeting concerning"],
 states:["All","Drafts","For review","For correction","For signature","Signed","Withdrawn"],
 ops:{create:"Save draft",edit:"Save corrections",submit:"Submit for review",approve:"Approve",return:"Return for correction",sign:"Sign internally",withdraw:"Withdraw document"}
 },
 es:{
 title:"Secretaría general",back:"Gobernanza",new:"Preparar un documento",choose:"Seleccionar titular en el directorio",empty:"No hay documentos accesibles.",error:"Documento no disponible o acción denegada. Verifique los permisos y la versión.",saved:"Acción registrada.",subject:"Asunto",body:"Contenido y detalles",place:"Lugar",date:"Fecha y hora UTC",event:"Lugar y fecha obligatorios para misiones, convocatorias, invitaciones y actas.",log:"Historial de decisiones",note:"Motivo obligatorio",confirm:"Confirmo esta firma interna en Preview.",print:"Imprimir o guardar como PDF",verify:"Verificar registro",inactive:"Mandato inactivo",preview:"PREVIEW • SIN VALIDEZ OFICIAL",signed:"Firma interna",unsigned:"SIN FIRMA",since:"En funciones desde",hint:"Revisión por otra persona autorizada y firma interna de la Dirección General.",type:"Tipo de documento",
 names:["Carta de nombramiento","Certificado de cargo","Constancia de funciones","Orden de misión","Convocatoria","Invitación oficial","Acta de reunión"],
 intro:["El registro recoge el nombramiento de","Este certificado confirma el cargo que ocupa","Esta constancia se refiere al mandato de","La siguiente misión se confía a","Esta convocatoria se dirige a","EDENLIFE International invita a","La presente acta recoge los trabajos de la reunión relativa a"],
 states:["Todos","Borradores","Por validar","Por corregir","Por firmar","Firmados","Retirados"],
 ops:{create:"Guardar borrador",edit:"Guardar cambios",submit:"Enviar a revisión",approve:"Validar",return:"Devolver para corregir",sign:"Firmar internamente",withdraw:"Retirar documento"}
 }
};
export type Operation=keyof typeof labels.fr.ops;
export function verification(d:DocumentRow){
 if(!uuid(d.id)||!d.reference||d.state!=="signed"||!d.rights.includes("active"))return null;
 return "https://edenlife-global-v2-preview-git-v2-global-platfo-d1a2c9-je-ho-pa.vercel.app/"+d.lang+"/dashboard/office?doc="+d.id;
}
export function input(form:FormData,lang:Locale){
 const field=(key:string)=>String(form.get(key)??"").trim();
 const op=field("op") as Operation,doc=field("doc"),v=Number(field("version"));
 if(!Object.hasOwn(labels.fr.ops,op))return null;
 const data:Record<string,string>={};
 if(op==="create"){
  const badge=field("badge"),kind=field("kind");
  if(!uuid(badge)||!kinds.includes(kind as Kind))return null;
  Object.assign(data,{badge,lang,kind});
 }else if(!uuid(doc)||!Number.isSafeInteger(v)||v<1)return null;
 if(op==="create"||op==="edit"){
  const subject=field("subject"),body=field("body"),place=field("place"),date=field("event");
  if(subject.length<3||subject.length>160||body.length<10||body.length>6000||place.length>150)return null;
  if(["MIS","CON","INV","PV"].includes(data.kind)&&(!date||!place))return null;
  if(date&&(!/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(date)||!Number.isFinite(Date.parse(date+"Z"))||new Date(date+"Z").toISOString().slice(0,16)!==date))return null;
  Object.assign(data,{subject,body,place,event_at:date?date+"Z":""});
 }
 if(op==="return"||op==="withdraw"){
  data.reason=field("reason");if(data.reason.length<5||data.reason.length>500)return null;
 }
 if(op==="sign"){if(field("confirm")!=="yes")return null;data.confirm="yes"}
 return {p_action:op,p_doc:op==="create"?null:doc,p_version:op==="create"?null:v,p_input:data};
}

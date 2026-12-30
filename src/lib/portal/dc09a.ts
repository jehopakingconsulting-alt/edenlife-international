import type {Locale} from "./access";
import type {Staff} from "./dc08n";
// Position titles follow the Preview registry. Duties are editable proposals, not permissions.
export const roles=[
 {
  "scope": "commission",
  "code": "COM",
  "title_fr": "Membre de la commission Collabo Pasteurs"
 },
 {
  "scope": "independent",
  "code": "DOSA",
  "title_fr": "Directeur(trice) des opérations et du soutien administratif"
 },
 {
  "scope": "independent",
  "code": "SSNCP",
  "title_fr": "Surintendant(e) spécial(e) national(e) des Collabo Pasteurs"
 },
 {
  "scope": "international",
  "code": "CI",
  "title_fr": "Coordonnateur(trice) international(e)"
 },
 {
  "scope": "international",
  "code": "DAFA",
  "title_fr": "Directeur(trice) des affaires financières et administratives"
 },
 {
  "scope": "international",
  "code": "DAP",
  "title_fr": "Directeur(trice) de la planification"
 },
 {
  "scope": "international",
  "code": "DCRP",
  "title_fr": "Directeur(trice) de la communication et des relations publiques"
 },
 {
  "scope": "international",
  "code": "DDL",
  "title_fr": "Directeur(trice) de la logistique"
 },
 {
  "scope": "international",
  "code": "DDS",
  "title_fr": "Directeur(trice) du développement stratégique"
 },
 {
  "scope": "international",
  "code": "DPP",
  "title_fr": "Directeur(trice) des prospectus et des projets"
 },
 {
  "scope": "international",
  "code": "PDG",
  "title_fr": "Président-directeur général"
 },
 {
  "scope": "international",
  "code": "SDRH",
  "title_fr": "Secrétaire et directeur(trice) des ressources humaines"
 },
 {
  "scope": "level1",
  "code": "CD",
  "title_fr": "Coordonnateur(trice) départemental(e)"
 },
 {
  "scope": "level1",
  "code": "RAFA",
  "title_fr": "Responsable des affaires financières et administratives"
 },
 {
  "scope": "level1",
  "code": "RCRP",
  "title_fr": "Responsable de la communication et des relations publiques"
 },
 {
  "scope": "level1",
  "code": "RDD",
  "title_fr": "Responsable des distributions"
 },
 {
  "scope": "level1",
  "code": "RDL",
  "title_fr": "Responsable de la logistique"
 },
 {
  "scope": "level1",
  "code": "RDP",
  "title_fr": "Responsable de la planification"
 },
 {
  "scope": "level1",
  "code": "RDS",
  "title_fr": "Responsable du développement stratégique"
 },
 {
  "scope": "level1",
  "code": "RPP",
  "title_fr": "Responsable des prospectus et des projets"
 },
 {
  "scope": "level1",
  "code": "SDRH",
  "title_fr": "Secrétaire et directeur(trice) des ressources humaines"
 },
 {
  "scope": "level2",
  "code": "CR",
  "title_fr": "Coordonnateur(trice) régional(e)"
 },
 {
  "scope": "level2",
  "code": "DR",
  "title_fr": "Délégué(e)"
 },
 {
  "scope": "level2",
  "code": "RDC",
  "title_fr": "Responsable de la communication"
 },
 {
  "scope": "level2",
  "code": "SR",
  "title_fr": "Secrétaire régional(e)"
 },
 {
  "scope": "level2",
  "code": "TR",
  "title_fr": "Trésorier(ère)"
 },
 {
  "scope": "level3",
  "code": "ALS",
  "title_fr": "Agent de liaison sectoriel"
 },
 {
  "scope": "level3",
  "code": "PP",
  "title_fr": "Porte-parole"
 },
 {
  "scope": "level3",
  "code": "SS",
  "title_fr": "Secrétaire"
 },
 {
  "scope": "national",
  "code": "DAC",
  "title_fr": "Directeur(trice) des affaires consulaires"
 },
 {
  "scope": "national",
  "code": "DACO",
  "title_fr": "Directeur(trice) des affaires commerciales"
 },
 {
  "scope": "national",
  "code": "DAM",
  "title_fr": "Directeur(trice) des affaires ministérielles"
 },
 {
  "scope": "national",
  "code": "DAP",
  "title_fr": "Directeur(trice) de la planification"
 },
 {
  "scope": "national",
  "code": "DCRP",
  "title_fr": "Directeur(trice) de la communication et des relations publiques"
 },
 {
  "scope": "national",
  "code": "DDL",
  "title_fr": "Directeur(trice) des distributions et de la logistique"
 },
 {
  "scope": "national",
  "code": "DDS",
  "title_fr": "Directeur(trice) du développement stratégique"
 },
 {
  "scope": "national",
  "code": "DN",
  "title_fr": "Directeur(trice) national(e)"
 },
 {
  "scope": "national",
  "code": "DPP",
  "title_fr": "Directeur(trice) des prospectus et des projets"
 },
 {
  "scope": "national",
  "code": "SGCN",
  "title_fr": "Secrétaire général(e) et consultant(e) national(e)"
 },
 {
  "scope": "national",
  "code": "TR",
  "title_fr": "Trésorier(ère)"
 }
];
const tasks:[string,string,string,string][]=[
 ["PDG","Fixer les priorités et présenter au CA le bilan des décisions et des risques.","Set priorities and report decisions and risks to the board.","Definir prioridades e informar al consejo sobre decisiones y riesgos."],
 ["CI DN CD CR","Réunir les équipes, répartir les actions et consolider les résultats du périmètre confié.","Convene teams, assign actions and consolidate results within the assigned scope.","Reunir equipos, distribuir acciones y consolidar resultados del ámbito asignado."],
 ["SDRH","Tenir le registre des mandats, suivre les échéances et signaler les besoins de formation en toute confidentialité.","Maintain appointment records, track deadlines and flag training needs in confidence.","Mantener el registro de mandatos, vigilar plazos y comunicar necesidades de formación con confidencialidad."],
 ["DDS RDS","Analyser les besoins, proposer des priorités et documenter les résultats attendus.","Assess needs, recommend priorities and document expected outcomes.","Analizar necesidades, proponer prioridades y documentar los resultados esperados."],
 ["DPP RPP","Préparer les dossiers de projets et suivre les jalons, les budgets et les pièces justificatives.","Prepare project files and track milestones, budgets and supporting records.","Preparar expedientes de proyectos y seguir hitos, presupuestos y justificantes."],
 ["DAFA RAFA TR","Rapprocher recettes et dépenses, classer les justificatifs et signaler les écarts à la direction.","Reconcile income and expenses, file receipts and flag discrepancies to management.","Conciliar ingresos y gastos, archivar comprobantes e informar de diferencias a la dirección."],
 ["DCRP RCRP RDC PP","Vérifier les sources et les autorisations avant de diffuser les messages approuvés.","Verify sources and permissions before sharing approved messages.","Verificar fuentes y permisos antes de difundir mensajes aprobados."],
 ["DDL RDL RDD","Planifier les livraisons, suivre les stocks et consigner les distributions et les écarts.","Plan deliveries, track stock and record distributions and discrepancies.","Planificar entregas, controlar existencias y registrar distribuciones y diferencias."],
 ["DAP RDP","Tenir à jour le calendrier des activités, leurs responsables et les échéances à risque.","Maintain the activity calendar, owners and deadlines at risk.","Mantener el calendario de actividades, responsables y plazos en riesgo."],
 ["SGCN SR SS","Préparer les réunions, consigner les décisions et suivre les suites à donner.","Prepare meetings, record decisions and track follow-up.","Preparar reuniones, registrar decisiones y seguir las acciones pendientes."],
 ["DACO","Recenser les possibilités de partenariat commercial et présenter les engagements envisagés pour validation.","Identify commercial partnerships and submit proposed commitments for approval.","Identificar alianzas comerciales y someter compromisos a aprobación."],
 ["DAC","Orienter les demandes consulaires vers les autorités compétentes et suivre les démarches autorisées.","Refer consular requests to the appropriate authorities and follow authorized procedures.","Remitir solicitudes consulares a la autoridad competente y seguir los trámites autorizados."],
 ["DAM","Organiser la concertation avec les responsables ministériels et documenter les initiatives communes.","Coordinate ministry leaders and document joint initiatives.","Coordinar a los responsables ministeriales y documentar iniciativas comunes."],
 ["DOSA","Suivre les opérations nationales et départementales, relever les blocages et assurer la liaison avec le CA international.","Monitor national and departmental operations, flag obstacles and liaise with the international board.","Supervisar operaciones nacionales y departamentales, informar de obstáculos y enlazar con el consejo internacional."],
 ["SSNCP","Accompagner les commissions Collabo Pasteurs et consolider les besoins de formation et de soutien.","Support local pastor committees and consolidate training and support needs.","Apoyar a las comisiones pastorales y consolidar necesidades de formación y apoyo."],
 ["COM","Examiner les candidatures pastorales du département et consigner les décisions motivées de la commission.","Review local pastoral applications and document the committee’s reasons for decisions.","Revisar candidaturas pastorales del departamento y documentar las decisiones motivadas de la comisión."],
 ["ALS DR","Recueillir les besoins locaux, assurer la liaison avec la coordination et suivre les actions convenues.","Collect local needs, liaise with coordinators and follow agreed actions.","Recoger necesidades locales, enlazar con la coordinación y seguir las acciones acordadas."]
];
export const title=(l:Locale)=>({fr:"EDENLIFE PEOPLE · Personnel",en:"EDENLIFE PEOPLE · Staff",es:"EDENLIFE PEOPLE · Personal"})[l];
export function duty(code:string,l:Locale){
 return tasks.find(a=>a[0].split(" ").includes(code))?.[{fr:1,en:2,es:3}[l]]??"";
}
export const deliverable=(l:Locale)=>({
 fr:"Présenter un bilan mensuel des actions, résultats, difficultés et prochaines étapes. Respecter le périmètre du mandat et la confidentialité des dossiers.",
 en:"Report monthly on actions, results, issues and next steps. Respect the scope of the appointment and keep records confidential.",
 es:"Informar cada mes de acciones, resultados, dificultades y próximos pasos. Respetar el ámbito del mandato y la confidencialidad de los expedientes."
})[l];
export function nomination(person:Staff,l:Locale){
 const role=person.position_code+" · "+person.title_fr;
 const scope=[person.country,person.territory].filter(Boolean).join(" / ");
 const date=(d:string)=>new Date(d).toLocaleDateString(l,{dateStyle:"long",timeZone:"UTC"});
 const term=date(person.starts)+(person.ends?" — "+date(person.ends):"");
 const text={
 fr:["Nomination", "Votre nomination à la fonction suivante figure au registre des mandats", "Périmètre", "Mandat", "Nous vous remercions de votre engagement au service des communautés."],
 en:["Appointment","Your appointment to the following position is on record","Scope","Term","Thank you for your commitment to our communities."],
 es:["Nombramiento","Su nombramiento para el siguiente cargo consta en el registro","Ámbito","Mandato","Gracias por su compromiso con nuestras comunidades."]
 }[l];
 return {subject:(text[0]+" · "+role).slice(0,160),body:[person.full_name+",",text[1]+" — "+role+".",text[2]+" · "+scope,text[3]+" · "+term+" (UTC)",duty(person.position_code,l),deliverable(l),text[4]].join("\n\n")};
}
export type FileView={ticket:string|null;dg:boolean;issues:number;reports:{period:string;due:string;sent:string|null;state:string;late:boolean}[];decisions:number[]};

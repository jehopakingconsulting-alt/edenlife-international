import {notFound,redirect} from "next/navigation";
import {identityPreview} from "@/lib/portal/dc08m";
import {getPortalContext} from "@/lib/portal/server";
import {localeOf} from "@/lib/portal/access";
import {roles,duty,deliverable} from "@/lib/portal/dc09a";
import {uuid} from "@/lib/portal/dc08d-model";
import MfaPanel from "@/components/MfaPanel";
import Print from "./Print";
import {assess} from "./actions";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false},referrer:"no-referrer" as const};
const labels={
 fr:["Mon espace","Parcours obligatoires","Attestations","À terminer","Aucun parcours disponible. Les invitations acceptées et les mandats actifs apparaîtront ici.","Intégration","Formation en poste","Essais","Mes parcours","Suivi des compétences","Confidentialité","Rapport mensuel","Limites du mandat","Responsabilité du poste","Réservez les dossiers aux personnes habilitées. Si une décision dépasse votre mandat, transmettez-la au responsable compétent et gardez une trace de la demande.","Qui peut recevoir un dossier confidentiel ?","Tous les collègues","Les personnes habilitées uniquement","À quelle fréquence rendre compte des activités ?","Chaque mois","Chaque année","Une décision dépasse votre mandat. Que faire ?","Décider seul","Saisir le responsable compétent","Quelle tâche relève de votre fonction ?","Évaluation · 4 bonnes réponses requises. Vous pouvez réessayer.","Vérifier mes réponses","À revoir","Acquis","Attestation interne de formation","a validé les quatre compétences du parcours","Cette attestation interne ne confère ni mandat ni accréditation externe.","Imprimer ou enregistrer en PDF","Action impossible. Actualisez le parcours.","Recrutement","Tous les parcours","Ouvrir","Exercice · Ne transmettez aucun document personnel."],
 en:["My space","Required learning","Certificates","Remaining","No courses available. Accepted invitations and active appointments will appear here.","Onboarding","In-service training","Attempts","My courses","Skills overview","Confidentiality","Monthly report","Authority limits","Role responsibilities","Share records only with authorized people. Refer decisions outside your authority to the appropriate supervisor and record the request.","Who may receive a confidential file?","All colleagues","Authorized people only","How often should you report activities?","Monthly","Yearly","A decision exceeds your authority. What should you do?","Decide alone","Refer it to the supervisor","Which task belongs to your role?","Assessment · All four answers must be correct. You may retry.","Check answers","Review","Passed","Internal training certificate","passed all four competencies for","This internal certificate grants no appointment or external accreditation.","Print or save as PDF","Action unavailable. Reload the course.","Recruitment","All courses","Open","Exercise · Do not send personal documents."],
 es:["Mi espacio","Formación obligatoria","Constancias","Pendientes","No hay cursos disponibles. Aquí aparecerán las invitaciones aceptadas y los mandatos activos.","Incorporación","Formación en el puesto","Intentos","Mis cursos","Seguimiento de competencias","Confidencialidad","Informe mensual","Límites del mandato","Responsabilidad del puesto","Comparta expedientes solo con personas autorizadas. Si una decisión supera su mandato, remítala al responsable y registre la solicitud.","¿Quién puede recibir un expediente confidencial?","Todos los compañeros","Solo personas autorizadas","¿Con qué frecuencia se informa de las actividades?","Cada mes","Cada año","Una decisión supera su mandato. ¿Qué debe hacer?","Decidir por su cuenta","Remitirla al responsable","¿Qué tarea corresponde a su puesto?","Evaluación · Se requieren cuatro aciertos. Puede volver a intentarlo.","Comprobar respuestas","Repasar","Logrado","Constancia interna de formación","ha superado las cuatro competencias del curso","Esta constancia interna no otorga un mandato ni una acreditación externa.","Imprimir o guardar en PDF","Acción no disponible. Actualice el curso.","Selección","Todos los cursos","Abrir","Ejercicio · No envíe documentos personales."]
};
type Row={ref:string;own:boolean;name:string;job:string;area:string;country:string;unit:string;onboarding:boolean;attempts:number;marks:boolean[]|null;assessed:string;certificate:string|null};
export default async function Academy({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{ref?:string;error?:string}>}){
 if(!identityPreview())notFound();
 const l=localeOf((await params).locale),t=labels[l],ctx=await getPortalContext(),q=await searchParams;
 if(ctx.state==="visitor")redirect("/"+l+"/login");
 if(ctx.state==="mfa")return <MfaPanel locale={l}/>;
 if(ctx.state!=="allowed"||q.ref!==undefined&&!uuid(q.ref))notFound();
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.sub!==ctx.userId)notFound();
 if(claims.data.claims.aal!=="aal2")return <MfaPanel locale={l}/>;
 const {data,error}=await ctx.supabase.rpc("dc09c_academy",{p_ref:q.ref??null,answers:null});
 if(error||!Array.isArray(data))return <p role="alert">{t[33]}</p>;
 const rows:Row[]=data,root="/"+l+"/dashboard",path=root+"/academy",done=rows.filter(r=>r.certificate).length;
 if(q.ref&&!rows.length)notFound();
 return <section className="mx-auto max-w-5xl space-y-7 px-5 py-10 text-[#072f5b] [overflow-wrap:anywhere]">
 <div className="rounded-2xl bg-[#072f5b] p-6 text-white sm:p-9 print:hidden">
 <nav className="flex flex-wrap gap-5 text-sm underline"><a href={root}>← {t[0]}</a><a href={root+"/recruitment"}>{t[34]}</a>{q.ref&&<a href={path}>{t[35]}</a>}</nav>
 <h1 className="my-5 text-3xl font-bold">EDENLIFE Academy</h1>
 <p className="font-bold text-sky-200">{t[1]} · {rows.length}　 {t[2]} · {done}　 {t[3]} · {rows.length-done}</p></div>
 {q.error&&<p role="alert">{t[33]}</p>}
 {!rows.length&&<p>{t[4]}</p>}
 {[true,false].map(own=>{
 const group=rows.filter(r=>r.own===own);
 return group.length>0&&<div className="space-y-4" key={String(own)}><h2 className="text-2xl font-bold print:hidden">{own?t[8]:t[9]}</h2>
 {group.map(r=>{
 const lesson=duty(r.job,l),scope=[r.area,r.country,r.unit].filter(Boolean).join(" / ");
 const alternatives=roles.filter(x=>x.scope===r.area&&duty(x.code,l)!==lesson);
 const choices=[...alternatives,...roles].filter(x=>duty(x.code,l)!==lesson).slice(0,2).map(x=>[x.code,duty(x.code,l)]);
 choices.splice(parseInt(r.ref[0],16)%3,0,[r.job,lesson]);
 const quiz:[string,string,string[][]][]=[["privacy",t[15],[["all",t[16]],["restricted",t[17]]]],["report",t[18],[["monthly",t[19]],["annual",t[20]]]],["scope",t[21],[["alone",t[22]],["refer",t[23]]]],["task",t[24],choices]];
 return <article key={r.ref} className="space-y-4 rounded-xl border border-slate-200 p-5">
 <div className="space-y-3 print:hidden"><p className="text-sm font-bold text-sky-700">{r.onboarding?t[5]:t[6]} · {scope}</p>
 <h3 className="text-xl font-bold">{r.name} · {r.job}</h3>
 <p>{t[7]} · {r.attempts}　{r.marks?.filter(Boolean).length??0}/4</p>
 <ul className="grid gap-2 sm:grid-cols-2">{quiz.map(([key],i)=><li className={r.marks?.[i]?"text-emerald-800":"text-slate-700"} key={key}>{t[10+i]} · {r.marks?(r.marks[i]?t[28]:t[27]):"—"}</li>)}</ul>
 {!q.ref&&<a className="inline-block font-bold underline" href={path+"?ref="+r.ref}>{r.certificate?t[29]:t[36]} →</a>}</div>
 {q.ref&&own&&!r.certificate&&lesson&&<form className="space-y-6" action={assess.bind(null,l,r.ref)}>
 <div className="space-y-3 border-l-4 border-yellow-400 bg-sky-50 p-5 leading-7"><p>{t[14]}</p><p>{deliverable(l)}</p><p><b>{r.job} · </b>{lesson}</p></div>
 <p className="font-bold">{t[25]}</p>
 {quiz.map(([key,prompt,options],i)=><fieldset key={key}><legend className="mb-2 font-bold">{i+1}. {prompt}</legend>
 {options.map(([value,label])=><label className="flex cursor-pointer items-center gap-3 rounded-lg p-3 hover:bg-sky-50" key={value}><input type="radio" required name={key} value={value}/>{label}</label>)}</fieldset>)}
 <button className="rounded-lg bg-[#07366d] px-6 py-3 font-bold text-white">{t[26]}</button></form>}
 {q.ref&&r.certificate&&<div className="space-y-6 border-t-4 border-yellow-400 bg-sky-50 px-4 py-10 text-center print:break-inside-avoid">
 <style>{'@media print{body>header,body>footer,body>nav{display:none!important}}'}</style>
 <p className="font-bold tracking-widest">EDENLIFE INTERNATIONAL · ACADEMY</p><h3 className="text-3xl font-bold">{t[29]}</h3>
 <p className="text-2xl">{r.name}</p><p>{t[30]} <b>{r.job}</b> · {scope}</p><p>{lesson}</p>
 <p>4 / 4 · {new Date(r.assessed).toLocaleDateString(l,{timeZone:"UTC",dateStyle:"long"})} · V1</p>
 <code>{r.certificate}</code><p>{t[31]}</p><Print label={t[32]}/></div>}
 </article>})}</div>})}</section>
}

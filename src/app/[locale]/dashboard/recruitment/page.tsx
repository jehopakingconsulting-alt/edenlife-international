import {notFound,redirect} from "next/navigation";
import {identityPreview} from "@/lib/portal/dc08m";
import {getPortalContext} from "@/lib/portal/server";
import {localeOf} from "@/lib/portal/access";
import {roles,duty,deliverable} from "@/lib/portal/dc09a";
import MfaPanel from "@/components/MfaPanel";
import {processCase} from "./actions";
import Apply from "./Apply";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false},referrer:"no-referrer" as const};
const copy={
 fr:["Recrutement et intégration","Dossier transmis","Présélection","Entretien","Recommandation","Validation de la direction","Invitation acceptée","Formation terminée","Refus","Retrait","Mandat actif","Retour","Action enregistrée.","Action impossible. Vérifiez les champs, les doublons et vos droits.","Justificatif","Présélectionner","Planifier en UTC","Recommander","Valider la candidature","Refuser","Accepter l’invitation","Retirer ma candidature","Motif partagé avec le candidat (10 caractères minimum)","Préparer le courriel","Votre candidature a été validée. Ouvrez votre espace pour répondre à l’invitation.","Qui peut consulter un dossier ?","Les personnes habilitées","Tout le monde","Quand faut-il transmettre le bilan ?","Chaque année","Chaque mois","J’ai lu les responsabilités du poste.","Vérifier mes réponses","Le poste exige un mandat distinct et accepté.","Préparer le mandat","Aucun dossier à afficher.","PDF de 350 ko maximum par fichier."],
 en:["Recruitment and onboarding","Submitted","Shortlisted","Interview","Recommended","Management approval","Invitation accepted","Training complete","Rejected","Withdrawn","Active appointment","Back","Saved.","Unable to proceed. Check fields, duplicates and permissions.","Supporting document","Shortlist","Schedule in UTC","Recommend","Approve application","Reject","Accept invitation","Withdraw application","Reason shared with applicant (10 characters minimum)","Draft email","Your application was approved. Open your account to respond to the invitation.","Who may view a file?","Authorized people","Everyone","When is the report due?","Yearly","Monthly","I have read the responsibilities.","Check my answers","The role requires a separate, accepted appointment.","Prepare appointment","No applications to display.","PDF up to 350 kB each."],
 es:["Selección e incorporación","Enviada","Preselección","Entrevista","Recomendación","Aprobación de la dirección","Invitación aceptada","Formación completada","Rechazada","Retirada","Mandato activo","Volver","Guardado.","Revise los campos, los duplicados y sus permisos.","Justificante","Preseleccionar","Programar en UTC","Recomendar","Aprobar la candidatura","Rechazar","Aceptar la invitación","Retirar mi candidatura","Motivo visible para el candidato (mínimo 10 caracteres)","Preparar correo","Su candidatura fue aprobada. Acceda a su cuenta para responder a la invitación.","¿Quién puede consultar el expediente?","Personas autorizadas","Todo el mundo","¿Cuándo se presenta el informe?","Cada año","Cada mes","He leído las responsabilidades.","Verificar mis respuestas","El cargo exige un mandato separado y aceptado.","Preparar mandato","No hay candidaturas.","PDF de hasta 350 kB cada uno."]
};
type Case={id:string;stage:string;active:boolean;own:boolean;dg:boolean;proof:boolean;area:string;job:string;name:string;country:string;unit:string;motivation:string;created:string;interview:string;recipient:string;email:string;history:{stage:string;at:string;reason:string}[]|null};
export default async function Recruitment({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{result?:string}>}){
 if(!identityPreview())notFound();
 const l=localeOf((await params).locale),t=copy[l],ctx=await getPortalContext(),root="/"+l+"/dashboard",path=root+"/recruitment";
 if(ctx.state==="visitor")redirect("/"+l+"/login");
 if(ctx.state==="mfa")return <MfaPanel locale={l}/>;
 if(ctx.state!=="allowed")notFound();
 const claims=await ctx.supabase.auth.getClaims();
 if(claims.error||claims.data?.claims.sub!==ctx.userId)notFound();
 if(claims.data.claims.aal!=="aal2")return <MfaPanel locale={l}/>;
 const {data,error}=await ctx.supabase.rpc("dc09b_people",{op:"list",p:{}});
 if(error||!data)return <p role="alert">{t[13]}</p>;
 const result=(await searchParams).result,act=processCase.bind(null,l);
 const status=(s:string)=>t[1+["submitted","shortlisted","interview","recommended","approved","accepted","trained","rejected","withdrawn"].indexOf(s)];
 const date=(d:string)=>new Date(d).toLocaleString(l,{timeZone:"UTC",dateStyle:"medium",timeStyle:"short"})+" UTC";
 return <section className="mx-auto max-w-4xl space-y-6 px-5 py-10 text-[#082e5b] [overflow-wrap:anywhere] [&_a]:font-semibold [&_a]:underline [&_button]:rounded-lg [&_button]:bg-[#07366d] [&_button]:p-3 [&_button]:text-white [&_input:not([type=checkbox])]:block [&_input]:max-w-full [&_input]:border [&_input]:p-2 [&_select]:block [&_select]:w-full [&_select]:border [&_select]:p-2 [&_textarea]:block [&_textarea]:w-full [&_textarea]:border [&_textarea]:p-2">
 <a href={root}>← {t[11]}</a><h1 className="text-3xl font-bold">{t[0]}</h1>
 {result&&<p role="status">{result==="ok"?t[12]:result==="pdf"?t[36]:t[13]}</p>}
 <Apply locale={l} countries={data.countries} units={data.units}/>
 {!data.cases.length&&<p>{t[35]}</p>}
 {data.cases.map((r:Case)=>{
 const s=r.stage,role=roles.find(x=>x.scope===r.area&&x.code===r.job);
 const ids=<><input type="hidden" name="id" value={r.id}/><input type="hidden" name="stage" value={s}/></>;
 const btn=(op:string,i:number)=><button name="op" value={op}>{t[i]}</button>;
 return <article key={r.id} className="space-y-4 rounded-xl border p-5">
 <p className="font-semibold text-sky-800">{r.active?t[10]:status(s)} · {date(r.created)}</p>
 <h2 className="text-xl font-bold">{r.name} · {role?.title_fr} ({r.job})</h2>
 <p>{[r.area,r.country,r.unit].filter(Boolean).join(" · ")}</p><p>{r.motivation}</p>
 <a href={path+"/files?id="+r.id+"&file=cv"}>CV ↓</a> {r.proof&&<a href={path+"/files?id="+r.id+"&file=proof"}>{t[14]} ↓</a>}
 {r.interview&&<p>{t[3]} · {date(r.interview)}</p>}
 <ol>{r.history?.map(e=><li key={e.stage}>{date(e.at)} · {status(e.stage)} {e.reason}</li>)}</ol>
 <form action={act} className="grid gap-3">{ids}
 {!r.own&&s==="submitted"&&btn("shortlisted",15)}
 {!r.own&&s==="shortlisted"&&<><label>{t[3]} (UTC)<input type="datetime-local" name="date" required/></label>{btn("interview",16)}</>}
 {!r.own&&s==="interview"&&<><label>{t[22]}<textarea name="reason" minLength={10} maxLength={600} required/></label>{btn("recommended",17)}</>}
 {r.dg&&s==="recommended"&&btn("approved",18)}
 {r.own&&s==="approved"&&btn("accepted",20)}
 {r.own&&s==="accepted"&&<><p>{duty(r.job,l)} {deliverable(l)}</p>
 <label>{t[25]}<select required name="privacy"><option value="">—</option><option value="restricted">{t[26]}</option><option value="all">{t[27]}</option></select></label>
 <label>{t[28]}<select required name="report"><option value="">—</option><option value="annual">{t[29]}</option><option value="monthly">{t[30]}</option></select></label>
 <label><input type="checkbox" name="read" required value="yes"/> {t[31]}</label>{btn("trained",32)}</>}
 </form>
 {!r.own&&(["submitted","shortlisted","interview"].includes(s)||(s==="recommended"&&r.dg))&&<details><summary>{t[19]}</summary><form action={act}>{ids}<label>{t[22]}<textarea name="reason" minLength={10} maxLength={600} required/></label>{btn("rejected",19)}</form></details>}
 {r.own&&!["trained","withdrawn","rejected"].includes(s)&&<details><summary>{t[21]}</summary><form action={act}>{ids}{btn("withdrawn",21)}</form></details>}
 {s==="approved"&&r.email&&/^[a-z0-9._+-]+@[a-z0-9.-]+$/i.test(r.email)&&<a href={"mailto:"+r.email+"?subject="+encodeURIComponent("EDENLIFE International · "+t[0])+"&body="+encodeURIComponent(r.name+",\n\n"+t[24]+"\nhttps://edenlife-global-v2-preview-git-v2-global-platfo-d1a2c9-je-ho-pa.vercel.app"+path)}>{t[23]}</a>}
 {s==="trained"&&!r.active&&<p>{t[33]} {r.recipient&&<><code>{r.recipient}</code> · <a href={root+(r.area.startsWith("level")?"/pilotage":"/governance")}>{t[34]}</a></>}</p>}
 </article>})}</section>
}

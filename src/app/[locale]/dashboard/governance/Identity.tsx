"use client";
import {useActionState} from "react";
import type {Locale} from "@/lib/portal/access";
import type {Notice} from "@/lib/portal/dc08m";
import {acknowledge,replaceMandate} from "./mandateActions";
const words={
 fr:["Mes notifications","Journal des responsabilités","Invitation émise","Mandat activé","Invitation annulée","Fin du mandat","Accuser réception","Reçu le","En attente","Aucune notification.","Échec de l’opération. Actualisez le registre.","Remplacer le titulaire","Identifiant du successeur (UUID)","Motif du remplacement","Fin du nouveau mandat (UTC, au-delà de 72 h)","Le mandat actuel prend fin immédiatement. Le poste restera vacant jusqu’à l’activation du nouveau code.","Confirmer le remplacement","Transmettez ce code en privé avant le","Masquer et actualiser","Vous confirmez la réception uniquement. Pour activer votre mandat, utilisez le code transmis séparément.","Mes avis","Historique autorisé","Précédent","Suivant","N° de compte"],
 en:["My notifications","Responsibility log","Invitation issued","Appointment activated","Invitation cancelled","Appointment ended","Acknowledge","Received on","Pending","No notifications.","Action failed. Refresh the register.","Replace holder","Successor account ID (UUID)","Reason for replacement","New term ends (UTC, beyond 72 h)","The current term ends immediately. The seat remains vacant until the new code is activated.","Confirm replacement","Send this code privately before","Hide and refresh","This only confirms receipt. Activate the appointment with the separately provided code.","My notices","Authorized history","Previous","Next","Account ID"],
 es:["Mis notificaciones","Historial de responsabilidades","Invitación emitida","Mandato activado","Invitación cancelada","Fin del mandato","Acusar recibo","Recibido el","Pendiente","Sin notificaciones.","Error. Actualice el registro.","Reemplazar titular","ID del sucesor (UUID)","Motivo del reemplazo","Fin del mandato (UTC, después de 72 h)","El mandato actual termina de inmediato. El puesto queda vacante hasta activar el nuevo código.","Confirmar reemplazo","Envíe el código en privado antes del","Ocultar y actualizar","Solo confirma la recepción. Active el mandato con el código enviado por separado.","Mis avisos","Historial autorizado","Anterior","Siguiente","ID de cuenta"]
};
const button="min-h-11 rounded-xl bg-[#07366d] px-4 py-2 font-semibold text-white disabled:opacity-60";
const field="block min-h-11 w-full min-w-0 rounded-xl border border-slate-400 p-2";
function stamp(value:string,l:Locale){
 return new Date(value).toLocaleString(l,{dateStyle:"medium",timeStyle:"short",timeZone:"UTC"})+" UTC";
}
function Receipt({locale,id}:{locale:Locale;id:string}){
 const [result,submit,busy]=useActionState(acknowledge.bind(null,locale),"");
 return <form action={submit}><input type="hidden" name="notice" value={id}/>
 <button className={button} disabled={busy||result==="ok"}>{words[locale][6]}</button>
 {result==="denied"&&<p role="alert">{words[locale][10]}</p>}</form>
}
export function Notices({locale,rows,register,page,failed,user}:{locale:Locale;rows:Notice[];register:boolean;page:number;failed:boolean;user:string}){
 const t=words[locale],url=(reg:boolean,p:number)=>"?history="+Number(reg)+"&notices="+p+"#identity";
 return <section id="identity" className="scroll-mt-28 rounded-3xl border border-blue-100 bg-white p-4 text-slate-900 [overflow-wrap:anywhere] sm:p-6">
 <nav className="flex flex-wrap gap-4 font-semibold text-blue-900 underline"><a href={url(false,1)}>{t[20]}</a><a href={url(true,1)}>{t[21]}</a></nav>
 <h2 className="my-3 text-2xl font-bold">{t[register?1:0]}</h2>
 {!register&&<><p className="mb-2 text-sm">{t[24]} · <code className="select-all break-all">{user}</code></p><p className="rounded-xl bg-blue-50 p-3 text-sm">{t[19]}</p></>}
 {failed?<p role="alert">{t[10]}</p>:rows.length===0?<p className="py-4">{t[9]}</p>:rows.slice(0,25).map(r=>
 <article key={r.id} className="grid items-center gap-3 border-b py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,15rem)]">
 <div className="min-w-0"><h3 className="font-bold text-[#07366d]">{t[{issued:2,activated:3,cancelled:4,ended:5}[r.event_kind]]} · {r.position_code}</h3>
 <p>{r.territory||"International"} · {stamp(r.recorded_at,locale)}</p>
 {!register&&r.event_kind==="issued"&&<a className="inline-block py-2 font-semibold text-blue-900 underline" href={r.scope==="territorial"?"/"+locale+"/dashboard/territorial-reports":"#appointment"}>{locale==="fr"?"Accéder au formulaire d’activation":locale==="en"?"Open activation form":"Abrir el formulario de activación"} →</a>}
 {register&&<p className="break-all text-xs">{t[24]} · {r.subject_id}</p>}</div>
 {r.acknowledged_at?<p className="text-sm font-semibold text-emerald-800">{t[7]} {stamp(r.acknowledged_at,locale)}</p>:register?<span className="text-amber-900">{t[8]}</span>:<Receipt id={r.id} locale={locale}/>}
 </article>)}
 <nav className="mt-3 flex flex-wrap gap-4 underline">{page>1&&<a href={url(register,page-1)}>← {t[22]}</a>}{rows.length>25&&page<9999&&<a href={url(register,page+1)}>{t[23]} →</a>}</nav></section>
}
export function Replacement({locale,id,office}:{locale:Locale;id:string;office:boolean}){
 const t=words[locale],[r,submit,busy]=useActionState(replaceMandate,{status:""});
 if(r.code&&r.expiry)return <section role="status" className="my-3 rounded-xl bg-amber-50 p-3">{t[17]} {stamp(r.expiry,locale)}
 <code className="block select-all break-all py-3">{r.code}</code><button type="button" className={button} onClick={()=>window.location.reload()}>{t[18]}</button></section>;
 return <details className="mt-3 rounded-xl bg-slate-50 p-3"><summary className="cursor-pointer font-bold text-blue-900">{t[11]}</summary>
 <form action={submit} className="mt-3 grid min-w-0 grid-cols-1 gap-3">
 <input type="hidden" name="id" value={id}/><input type="hidden" name="kind" value={office?"office":"seat"}/>
 <label>{t[12]}<input className={field} name="next" required minLength={36} maxLength={36}/></label>
 <label>{t[13]}<textarea className={field} name="reason" required maxLength={500}/></label>
 {office&&<label>{t[14]}<input type="date" name="end" required className={field}/></label>}
 <label className="rounded-xl bg-amber-50 p-3"><input type="checkbox" required name="confirm" value="yes"/> {t[15]}</label>
 <button className={button} disabled={busy}>{t[16]}</button>{r.status==="denied"&&<p role="alert">{t[10]}</p>}
 </form></details>
}

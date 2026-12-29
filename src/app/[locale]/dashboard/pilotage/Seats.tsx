"use client";
import {Replacement} from "../governance/Identity";
import {useActionState,useState} from "react";
import {manage} from "./actions";
import type {Locale} from "@/lib/portal/access";
const labels={
fr:["Poste","Identifiant du compte (UUID)","Générer un code","Invitation en attente","Mandat actif","Motif de révocation","Révoquer","Opération refusée. Actualisez le registre.","Transmettez le code en privé. Il expire le","Masquer","Enregistré","Disponible","Confirmer la révocation"],
en:["Position","Account ID (UUID)","Generate code","Pending invitation","Active appointment","Reason for revocation","Revoke","Request denied. Refresh the register.","Send privately. Expires on","Hide","Saved","Available","Confirm revocation"],
es:["Cargo","ID de cuenta (UUID)","Generar código","Invitación pendiente","Mandato activo","Motivo de revocación","Revocar","Solicitud denegada. Actualice el registro.","Envíe en privado. Vence el","Ocultar","Guardado","Disponible","Confirmar revocación"]};
export type Seat={id:string;code:string;title:string;kind:"issue"|"invite"|"mandate";user?:string;expires?:string};
export default function Seats({locale,rows,replacement}:{locale:Locale;rows:Seat[];replacement:boolean}){
 const t=labels[locale], [state,action,busy]=useActionState(manage.bind(null,locale),{status:""});
 const [hidden,setHidden]=useState(false);
 return <div className="space-y-3">
 {state.token&&!hidden&&!busy&&<div role="status" className="rounded-xl bg-amber-50 p-4 text-slate-900">{t[8]} {new Date(state.expires!).toLocaleString(locale,{timeZone:"UTC"})} UTC
 <code className="block select-all break-all py-3">{state.token}</code><button type="button" className="underline" onClick={()=>setHidden(true)}>{t[9]}</button></div>}
 {!busy&&state.status&&<p role="status">{state.status==="ok"?t[10]:t[7]}</p>}
 {rows.map(s=><details key={s.id} className="rounded-xl border border-slate-200 p-3">
 <summary className="cursor-pointer font-semibold">{s.code} · {s.title} — {s.kind==="issue"?t[11]:s.kind==="invite"?t[3]:t[4]}</summary>
 {s.user&&<p className="my-2 break-all text-sm">{s.user} {s.expires&&new Date(s.expires).toLocaleString(locale,{timeZone:"UTC"})+" UTC"}</p>}
 <form action={action} onSubmit={()=>setHidden(false)} className="mt-3 grid gap-3">
 <input type="hidden" name="id" value={s.id}/><input type="hidden" name="operation" value={s.kind}/>
 {s.kind==="issue"?<label>{t[1]}<input required minLength={36} maxLength={36} name="user" className="block w-full rounded-lg border p-2"/></label>:<>
 <label>{t[5]}<input required name="reason" maxLength={500} className="block w-full rounded-lg border p-2"/></label>
 <label><input type="checkbox" required/> {t[12]}</label></>}
 <button disabled={busy} className={"rounded-xl p-3 font-semibold text-white disabled:opacity-50 "+(s.kind==="issue"?"bg-blue-900":"bg-red-800")}>{s.kind==="issue"?t[2]:t[6]}</button></form>{replacement&&s.kind==="mandate"&&<Replacement locale={locale} id={s.id} office={false}/>}</details>)}
 </div>
}

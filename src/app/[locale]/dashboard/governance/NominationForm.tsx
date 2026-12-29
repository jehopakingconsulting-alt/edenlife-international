"use client";
import {useActionState,useState} from "react";
import {nominateAction} from "./actions";
import type {Locale} from "@/lib/portal/access";
type Country={id:string;name:string;can_nominate_commission:boolean};
type Unit={id:string;country_id:string;name:string};
type Position={scope:string;code:string;title:string};
const copy={fr:["Nouvelle nomination","Fonction","Pays","Département","Identifiant du compte destinataire (UUID)","Fin du mandat (UTC)","Générer le code","Code à transmettre au destinataire par un canal privé. Visible une seule fois ; valide 72 h.","Nomination refusée.","Masquer le code"],en:["New appointment","Position","Country","Department","Recipient account ID (UUID)","Mandate end (UTC)","Generate code","Send this code privately to the recipient. Shown once; valid for 72 hours.","Appointment denied.","Hide code"],es:["Nuevo nombramiento","Cargo","País","Departamento","Identificador de cuenta del destinatario (UUID)","Fin del mandato (UTC)","Generar código","Envíe este código de forma privada. Se muestra una vez; válido durante 72 h.","Nombramiento denegado.","Ocultar código"]};
export default function NominationForm({locale,countries,units,positions}:{locale:Locale;countries:Country[];units:Unit[];positions:Position[]}){
 const t=copy[locale], [position,setPosition]=useState(positions[0]?.scope+":"+positions[0]?.code),[country,setCountry]=useState(countries[0]?.id??""),[hidden,setHidden]=useState(false);
 const scope=position.split(":")[0];
 const [state,action,pending]=useActionState(nominateAction.bind(null,locale),{status:""});
 return <section className="rounded-2xl border bg-white p-5"><h2 className="mb-4 text-xl font-bold">{t[0]}</h2>
 <form action={action} onSubmit={()=>setHidden(false)} className="grid gap-3 sm:grid-cols-2">
 <label>{t[1]}<select name="position" value={position} onChange={e=>setPosition(e.target.value)} required className="block w-full rounded-lg border p-2">{positions.map(p=><option key={p.scope+":"+p.code} value={p.scope+":"+p.code}>{p.scope} · {p.code} · {p.title}</option>)}</select></label>
 {scope!=="international"&&<label>{t[2]}<select name="country" value={country} onChange={e=>setCountry(e.target.value)} required className="block w-full rounded-lg border p-2">{countries.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
 {scope==="commission"&&<label>{t[3]}<select name="unit" key={country} required className="block w-full rounded-lg border p-2">{units.filter(u=>u.country_id===country).map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></label>}
 <label>{t[4]}<input name="user" required maxLength={36} className="block w-full rounded-lg border p-2"/></label><label>{t[5]}<input type="date" name="end" required className="block w-full rounded-lg border p-2"/></label>
 <button disabled={pending} className="rounded-xl bg-[#07366d] px-4 py-2 font-semibold text-white disabled:opacity-50">{t[6]}</button></form>
 {state.status==="denied"&&<p role="alert" className="mt-3">{t[8]}</p>}
 {state.code&&!hidden&&<div className="mt-3 rounded-xl border p-3"><p>{t[7]}</p><code className="block select-all break-all py-3">{state.code}</code><button className="underline" onClick={()=>setHidden(true)}>{t[9]}</button></div>}
 </section>;
}

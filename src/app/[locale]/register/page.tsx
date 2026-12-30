"use client";
import {useLocale} from "next-intl";
import {useState} from "react";
import {localeOf} from "@/lib/portal/access";
import {useFormReady} from "@/components/useFormReady";
import ReferralHint from "@/components/ReferralHint";
const departments=[["ARTIBONITE","Artibonite"],["CENTRE","Centre"],["GRAND_ANSE","Grand’Anse"],["NIPPES","Nippes"],["NORD","Nord"],["NORD_EST","Nord-Est"],["NORD_OUEST","Nord-Ouest"],["OUEST1","Ouest 1"],["OUEST2","Ouest 2"],["SUD","Sud"],["SUD_EST","Sud-Est"]];
const copy={
 fr:["Devenir membre","Choisissez votre coordination de rattachement en Haïti. Le CD ou le SDRH de ce département examinera votre demande. Le dépôt ne crée pas de compte.","Nom complet","Adresse courriel","Ville ou commune","Coordination départementale","Choisir un département","J’accepte que mes renseignements soient utilisés par EDENLIFE International pour étudier ma demande et me contacter.","Envoyer ma demande","Demande reçue. Elle reste en attente de validation départementale.","Envoi impossible. Vérifiez les champs ou réessayez plus tard.","Vous avez déjà un compte ? Se connecter","Pour une autre zone géographique, contactez-nous."],
 en:["Become a member","Select your department in Haiti. Its CD or SDRH will review your request. Submitting this form does not create an account.","Full name","Email address","City or municipality","Department","Choose a department","I agree that EDENLIFE International may use my details to assess my application and contact me.","Submit application","Request received. Departmental approval is pending.","Unable to submit. Check your details or try later.","Already registered? Sign in","Contact us for other regions."],
 es:["Ser miembro","Seleccione su departamento en Haití. El CD o el SDRH de ese departamento revisará su solicitud. Este formulario no crea una cuenta.","Nombre completo","Correo electrónico","Ciudad o municipio","Departamento","Elija un departamento","Acepto que EDENLIFE International utilice mis datos para evaluar mi solicitud y contactarme.","Enviar solicitud","Solicitud recibida. Pendiente de aprobación departamental.","No se pudo enviar. Revise los datos o inténtelo más tarde.","¿Ya tiene una cuenta? Iniciar sesión","Contáctenos para otras regiones."]
};
export default function Register(){
 const locale=localeOf(useLocale()),t=copy[locale],ready=useFormReady();
 const [state,set]=useState("idle");
 const field="mt-2 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-normal";
 return <section className="bg-slate-50 px-3 py-12"><div className="mx-auto max-w-xl rounded-3xl border border-sky-100 bg-white p-5 shadow-sm sm:p-9">
 <p className="text-xs font-bold tracking-widest text-sky-700">EDENLIFE INTERNATIONAL</p>
 <h1 className="mt-3 text-3xl font-extrabold text-blue-950">{t[0]}</h1><ReferralHint locale={locale}/>
 <p className="my-5 leading-7 text-slate-600">{t[1]}</p>
 {state==="done"?<p role="status" className="rounded-xl bg-green-50 p-4 text-green-900">{t[9]}</p>:
 <form method="post" onSubmit={async e=>{
  e.preventDefault();if(state==="busy")return;
  const data=new FormData(e.currentTarget);set("busy");
  try{
   const r=await fetch("/api/membership",{method:"POST",headers:{"content-type":"application/json"},
    body:JSON.stringify({...Object.fromEntries(data),locale,consent:data.has("consent")})});
   set(r.ok&&(await r.json()).accepted?"done":"error");
  }catch{set("error")}
 }}>
 <fieldset disabled={!ready||state==="busy"} className="min-w-0 space-y-5 text-sm font-semibold">
 {["name","email","city"].map((k,i)=><label key={k} className="block">{t[i+2]} *
 <input className={field} name={k} required minLength={2} maxLength={[150,254,100][i]} autoComplete={["name","email","address-level2"][i]} type={i===1?"email":"text"}/></label>)}
 <label className="block">{t[5]} *<select required name="department" className={field}>
 <option value="">{t[6]}</option>{departments.map(([code,name])=><option key={code} value={code}>{name}</option>)}</select></label>
 <label className="flex gap-3 font-normal"><input type="checkbox" required name="consent" className="mt-1 size-4 shrink-0"/>{t[7]}</label>
 <input hidden name="website" autoComplete="off"/>
 {state==="error"&&<p role="alert" className="text-red-800">{t[10]}</p>}
 <button className="min-h-12 w-full rounded-full bg-[#1267b1] px-4 py-3 font-bold text-white disabled:opacity-60">{state==="busy"?"…":t[8]}</button>
 </fieldset></form>}
 <a className="mt-6 block text-sm font-bold text-blue-800 underline" href={"/"+locale+"/login"}>{t[11]}</a>
 <a className="mt-3 block text-sm text-blue-800 underline" href={"/"+locale+"/contact"}>{t[12]}</a>
 </div></section>
}

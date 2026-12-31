"use client";
import mail from "@/lib/mailboxes.json";

import {useFormReady} from "@/components/useFormReady";
import {usePathname} from "next/navigation";
import {useState} from "react";
const copy={
 fr:["Newsletter · Infolettre","Recevez les nouvelles des projets et les invitations aux formations.","Votre courriel","Je souhaite recevoir les courriels d’EDENLIFE International. Je peux me désabonner à tout moment.","M’inscrire","Consultez votre messagerie pour confirmer votre inscription.","Inscription indisponible. Réessayez plus tard ou écrivez-nous.","Patientez une minute avant de réessayer."],
 en:["Newsletter","Get project updates and invitations to training sessions.","Your email","I agree to receive emails from EDENLIFE International. I can unsubscribe at any time.","Subscribe","Check your inbox to confirm your subscription.","Subscription unavailable. Please try later or email us.","Wait one minute before trying again."],
 es:["Boletín","Reciba noticias de proyectos e invitaciones a cursos.","Correo electrónico","Acepto recibir correos de EDENLIFE International. Puedo darme de baja en cualquier momento.","Suscribirme","Revise su correo para confirmar la suscripción.","Suscripción no disponible. Inténtelo más tarde o escríbanos.","Espere un minuto antes de volver a intentarlo."]
};
export default function Newsletter({locale,landing=false}:{locale:keyof typeof copy;landing?:boolean}){
 const ready=useFormReady();
 const t=copy[locale];
 const [state,set]=useState(0);
 const path=usePathname();
 if(!landing&&/^\/(fr|es|en)\/?$/.test(path))return null;
 const saved={fr:"Demande enregistrée. L’abonnement reste en attente de confirmation par courriel.",en:"Request saved. Email confirmation is still pending.",es:"Solicitud registrada. Queda pendiente la confirmación por correo."};
 return <section id="newsletter" aria-labelledby="newsletter-title" className={"scroll-mt-28 grid grid-cols-1 gap-5 lg:grid-cols-2 "+(landing?"":"mb-10 border-b border-white/20 pb-9")}>
 <div><h2 id="newsletter-title" className="text-2xl font-bold text-white">{t[0]}</h2>
 <p className="mt-2">{t[1]}</p><a className="mt-2 inline-block text-sky-200 underline" href={"mailto:"+mail.infolettre}>{mail.infolettre}</a></div>
 <form method="post" className="min-w-0" aria-busy={state===1} onChange={()=>{if(state>1)set(0)}} onSubmit={async e=>{
   e.preventDefault();if(state===1)return;
   const form=e.currentTarget, data=new FormData(form);
   set(1);
   try{
     const r=await fetch("/api/newsletter",{method:"POST",headers:{"Content-Type":"application/json"},
       body:JSON.stringify({locale,email:data.get("email"),consent:data.has("consent"),website:data.get("website")})});
     const result=await r.json();
     if(r.status===202&&result.accepted){form.reset();set(result.queued?8:5)}
     else set(r.status===429?7:6);
   }catch{set(6)}
 }}>
 <fieldset disabled={!ready||state===1} className="min-w-0">
 <div className="flex flex-wrap gap-2"><input name="email" aria-label={t[2]} placeholder={t[2]} required type="email" autoComplete="email" maxLength={254} className="min-w-0 grow rounded-xl bg-white px-4 py-3 text-slate-900"/>
 <button className="rounded-xl bg-sky-200 px-5 py-3 font-bold text-blue-950 hover:bg-white">{state===1?"…":t[4]}</button></div>
 <input hidden name="website" autoComplete="off"/>
 <label className="mt-3 flex items-start gap-3 leading-5"><input className="mt-1 size-4 shrink-0" type="checkbox" name="consent" required/>{t[3]}</label>
 </fieldset><p role="status" className="mt-2 font-semibold text-white">{state===8?saved[locale]:state>1?t[state]:""}</p>
 </form></section>
}

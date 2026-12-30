"use client";
import {useState} from "react";
import {createClient} from "@/lib/supabase/client";
import type {Locale} from "@/lib/portal/access";
const labels={
 fr:["Accepter mon invitation","Adresse invitée","Code reçu par courriel","Vérifier mon invitation","Invitation invalide ou expirée. Vérifiez votre adresse et votre code.","Déconnectez-vous avant d’accepter une invitation.","Vous choisirez ensuite votre mot de passe. Ne partagez jamais votre code."],
 en:["Accept my invitation","Invited email","Email code","Verify invitation","Invalid or expired invitation. Check your address and code.","Sign out before accepting an invitation.","Next, choose your password. Never share your code."],
 es:["Aceptar mi invitación","Correo invitado","Código por correo","Verificar invitación","Invitación no válida o caducada. Verifica tu dirección y código.","Cierra la sesión antes de aceptar una invitación.","Después elegirás tu contraseña. Nunca compartas tu código."]
};
export default function Invitation({locale}:{locale:Locale}){
 const t=labels[locale], [busy,setBusy]=useState(false),[error,setError]=useState("");
 return <section className="mx-auto my-12 max-w-md rounded-2xl border bg-white p-6 text-blue-950">
 <h1 className="mb-4 text-2xl font-bold">{t[0]}</h1><p>{t[6]}</p>
 <form className="mt-6 grid gap-4" onSubmit={async e=>{
  e.preventDefault();if(busy)return;
  const form=e.currentTarget,data=new FormData(form);
  const email=String(data.get("email")).trim().toLowerCase(),token=String(data.get("otp")).trim();
  setBusy(true);setError("");
  try{
   const db=createClient();
   const session=await db.auth.getUser();
   if(session.data.user){setError(t[5]);return}
   const {data:verified,error}=await db.auth.verifyOtp({email,token,type:"invite"});
   if(error||!verified.session||verified.user?.email?.toLowerCase()!==email)throw Error();
   form.reset();window.location.replace("/"+locale+"/reset-password");
  }catch{setError(t[4])}finally{setBusy(false)}
 }}>
 <label>{t[1]}<input name="email" autoComplete="email" type="email" required className="mt-1 block w-full rounded-lg border p-3"/></label>
 <label>{t[2]}<input type="password" name="otp" inputMode="numeric" required pattern="[0-9]{6,10}" autoComplete="one-time-code" className="mt-1 block w-full rounded-lg border p-3"/></label>
 {error&&<p role="alert">{error}</p>}
 <button className="rounded-xl bg-blue-800 p-3 font-bold text-white" disabled={busy}>{t[3]}</button>
 </form></section>
}

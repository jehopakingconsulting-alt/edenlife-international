"use client";
import PortalPassword from "@/components/PortalPassword";
import PortalLogout from "@/components/PortalLogout";
import { useLocale } from "next-intl";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { localeOf } from "@/lib/portal/access";

const copy = {
  fr:{title:"Nouveau mot de passe",password:"Mot de passe (12 caractères minimum)",confirm:"Confirmer le mot de passe",save:"Enregistrer",error:"Impossible de modifier le mot de passe. Vérifiez la concordance et la validité du lien."},
  en:{title:"New password",password:"Password (at least 12 characters)",confirm:"Confirm password",save:"Save",error:"Unable to change password. Check the confirmation and validity of the link."},
  es:{title:"Nueva contraseña",password:"Contraseña (mínimo 12 caracteres)",confirm:"Confirmar contraseña",save:"Guardar",error:"No se pudo cambiar la contraseña. Compruebe la confirmación y la validez del enlace."},
} as const;
export default function ResetPasswordPage(){
 const locale=localeOf(useLocale()),t=copy[locale];
 const [password,setPassword]=useState(""),[confirm,setConfirm]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(false);
 const [saved,setSaved]=useState(false);
 async function submit(e:React.FormEvent){
   e.preventDefault(); if(busy)return; setError(false);
   if(password.length<12||password!==confirm){setError(true);return;}
   setBusy(true);
   try{
     const supabase=createClient();
     const {data:{user},error:authError}=await supabase.auth.getUser();
     if(authError||!user)throw new Error("No verified session");
     const {error}=await supabase.auth.updateUser({password});
     if(error)throw error;
     setPassword("");setConfirm("");setSaved(true);
     const result=await supabase.auth.signOut({scope:"local"});
     if(result.error)throw result.error;
     window.location.replace("/"+locale+"/login");
   }catch{setError(true);setBusy(false);}
 }
 return <section className="mx-auto max-w-md px-6 py-16">
  <h1 className="text-2xl font-bold">{t.title}</h1>
  {saved&&error?<div className="mt-5 space-y-4"><p role="alert">{{fr:"Mot de passe enregistré. La déconnexion a échoué. Réessayez de vous déconnecter.",en:"Password saved. Sign out failed. Please try signing out again.",es:"Contraseña guardada. No se pudo cerrar la sesión. Inténtelo de nuevo."}[locale]}</p><PortalLogout locale={locale}/></div>:<>
  {error&&<p role="alert" className="mt-4 text-red-700">{t.error}</p>}
  <form onSubmit={submit} className="mt-6 space-y-4">
   <PortalPassword newPassword disabled={busy} label={t.password} value={password} onChange={setPassword}/>
   <PortalPassword newPassword disabled={busy} label={t.confirm} value={confirm} onChange={setConfirm}/>
   <button disabled={busy} className="w-full rounded-lg bg-blue-700 p-3 font-semibold text-white disabled:opacity-50">{t.save}</button>
  </form></>}
 </section>;
}

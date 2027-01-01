"use client";
import {useFormReady} from "@/components/useFormReady";
import Image from "next/image";
import Link from "next/link";
import { useLocale } from "next-intl";
import PortalPassword from "@/components/PortalPassword";
import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { localeOf } from "@/lib/portal/access";

const formCopy = {
 fr:{title:"Connexion",subtitle:"Accédez à votre espace EDENLIFE",email:"Adresse électronique",password:"Mot de passe",submit:"Se connecter",forgot:"Mot de passe oublié ?",reset:"Envoyer une demande de réinitialisation",sent:"Si cette adresse est associée à un compte, vous recevrez les instructions de réinitialisation lorsque le service de messagerie est disponible.",error:"Connexion impossible. Vérifiez vos identifiants ou réessayez ultérieurement.",back:"Retour à la connexion",register:"Devenir membre",pending:"Retour au site"},
 en:{title:"Sign in",subtitle:"Access your EDENLIFE space",email:"Email address",password:"Password",submit:"Sign in",forgot:"Forgot your password?",reset:"Send a reset request",sent:"If this email belongs to an account, reset instructions will be sent when email service is available.",error:"Unable to sign in. Check your credentials or try again later.",back:"Back to sign in",register:"Become a member",pending:"Back to website"},
 es:{title:"Iniciar sesión",subtitle:"Acceda a su espacio EDENLIFE",email:"Correo electrónico",password:"Contraseña",submit:"Iniciar sesión",forgot:"¿Olvidó su contraseña?",reset:"Enviar solicitud de restablecimiento",sent:"Si este correo está asociado a una cuenta, recibirá instrucciones cuando el servicio de correo esté disponible.",error:"No se pudo iniciar sesión. Verifique los datos o inténtelo más tarde.",back:"Volver al inicio de sesión",register:"Ser miembro",pending:"Volver al sitio"}
} as const;
export default function LoginPage() {
 const ready=useFormReady();
  const locale=localeOf(useLocale()), t=formCopy[locale];
  const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(false),[recovery,setRecovery]=useState(false),[sent,setSent]=useState(false);
  const [invalidLink,setInvalidLink]=useState(false);
  useEffect(()=>{setInvalidLink(new URLSearchParams(window.location.search).get("error")==="auth")},[]);
  async function submit(e:React.FormEvent) {
    e.preventDefault(); if(busy)return;
    setInvalidLink(false);setBusy(true);setError(false);setSent(false);
    try {
      const supabase=createClient();
      if(recovery) {
        const result=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:window.location.origin+"/api/auth/callback?locale="+locale+"&purpose=recovery"});
        if(result.error)throw result.error;
        // Identical message for known and unknown email addresses.
        setSent(true);
      } else {
        const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
        if(error) throw error;
        window.location.replace("/"+locale+"/dashboard");
        return;
      }
    } catch { setError(true); }
    finally {setBusy(false);}
  }
  return <section className="min-h-[65vh] bg-slate-50 px-6 py-14">
    <div className="mx-auto max-w-md">
      <Image src="/logo-edenlife.png" alt="EDENLIFE International" width={119} height={48} className="mx-auto h-12 w-auto"/>
      <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-8">
        <h1 className="text-2xl font-bold">{recovery?t.forgot:t.title}</h1><p className="mt-2 text-slate-600">{t.subtitle}</p>
        {invalidLink&&<p role="alert" className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">{{fr:"Ce lien n’a pas pu être validé. Connectez-vous ou demandez un nouveau lien avec « Mot de passe oublié ? ».",en:"We could not verify this link. Sign in or use Forgot your password to request another link.",es:"No se pudo verificar el enlace. Inicie sesión o solicite otro enlace con «¿Olvidó su contraseña?»."}[locale]}</p>}
        {error&&<p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{recovery?{fr:"Demande impossible pour le moment. Réessayez plus tard.",en:"Unable to request a reset. Please try later.",es:"No se pudo solicitar el cambio. Inténtelo más tarde."}[locale]:t.error}</p>}
        {sent&&<p role="status" className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-900">{t.sent}</p>}
        <form method="post" onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-semibold">{t.email}<input disabled={!ready} type="email" required autoComplete="email" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-3"/></label>
          {!recovery&&<PortalPassword disabled={!ready||busy} label={t.password} value={password} onChange={setPassword}/>}
          <button type="submit" disabled={!ready||busy} className="w-full rounded-xl bg-blue-700 p-3 font-semibold text-white disabled:opacity-50">{recovery?t.reset:t.submit}</button>
        </form>
        <button type="button" disabled={!ready||busy} onClick={()=>{setInvalidLink(false);setRecovery(!recovery);setPassword("");setSent(false);setError(false);}} className="mt-4 text-sm font-semibold text-blue-700">{recovery?t.back:t.forgot}</button>
        <div className="mt-6 flex flex-wrap gap-4 text-sm font-semibold text-blue-700"><Link href={"/"+locale+"/register"}>{t.register}</Link><Link href={"/"+locale}>{t.pending}</Link></div>
      </div>
    </div>
  </section>;
}

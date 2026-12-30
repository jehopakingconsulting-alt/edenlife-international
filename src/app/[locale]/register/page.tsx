"use client";
import CountryPicker from "@/components/CountryPicker";
import ReferralHint from "@/components/ReferralHint";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { localeOf } from "@/lib/portal/access";

const copy={
 fr:{title:"Inscription",pending:"Les inscriptions publiques seront ouvertes après validation des conditions d’utilisation, de la confidentialité et du service de messagerie.",login:"Retour à la connexion",first:"Prénom",last:"Nom",email:"Adresse électronique",password:"Mot de passe (12 caractères minimum)",confirm:"Confirmer le mot de passe",terms:"J’ai lu et accepté les conditions d’utilisation et la politique de confidentialité.",submit:"Créer un compte",note:"Tout nouveau compte reçoit uniquement le rôle membre. Les rôles institutionnels exigent une attribution distincte.",success:"Si l’inscription peut être traitée, vous recevrez les instructions de confirmation.",error:"Vérifiez les informations et réessayez.",termsLink:"Conditions d’utilisation",privacy:"Confidentialité"},
 en:{title:"Registration",pending:"Public registration will open after the terms of use, privacy policy and email service have been approved.",login:"Back to sign in",first:"First name",last:"Last name",email:"Email address",password:"Password (at least 12 characters)",confirm:"Confirm password",terms:"I have read and accepted the terms of use and privacy policy.",submit:"Create an account",note:"New accounts receive only the member role. Institutional roles require separate assignment.",success:"If registration can be processed, you will receive confirmation instructions.",error:"Check the information and try again.",termsLink:"Terms of use",privacy:"Privacy"},
 es:{title:"Registro",pending:"El registro público se abrirá tras aprobar las condiciones de uso, la privacidad y el servicio de correo.",login:"Volver al inicio de sesión",first:"Nombre",last:"Apellido",email:"Correo electrónico",password:"Contraseña (mínimo 12 caracteres)",confirm:"Confirmar contraseña",terms:"He leído y aceptado las condiciones de uso y la política de privacidad.",submit:"Crear cuenta",note:"Las nuevas cuentas reciben únicamente el rol de miembro. Los roles institucionales requieren asignación separada.",success:"Si el registro se puede procesar, recibirá instrucciones de confirmación.",error:"Verifique los datos e inténtelo de nuevo.",termsLink:"Condiciones de uso",privacy:"Privacidad"}
} as const;
function approvedLink(value: string | undefined): string | null {
  if(!value)return null;
  try{const url=new URL(value);return url.protocol==="https:"?url.href:null;}catch{return null;}
}
export default function RegisterPage(){
 const locale=localeOf(useLocale()), t=copy[locale];
 const termsUrl=approvedLink(process.env.NEXT_PUBLIC_EDENLIFE_TERMS_URL),privacyUrl=approvedLink(process.env.NEXT_PUBLIC_EDENLIFE_PRIVACY_URL);
 const enabled=process.env.NEXT_PUBLIC_EDENLIFE_SIGNUP_ENABLED==="true"&&Boolean(termsUrl&&privacyUrl);
 const [first,setFirst]=useState(""),[last,setLast]=useState(""),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[confirm,setConfirm]=useState(""),[terms,setTerms]=useState(false),[busy,setBusy]=useState(false),[sent,setSent]=useState(false),[error,setError]=useState(false);
 async function submit(e:React.FormEvent){
   e.preventDefault();const country_iso=String(new FormData(e.currentTarget as HTMLFormElement).get("country")??"");if(!country_iso||!enabled||busy)return;setError(false);
   if(!terms||!first.trim()||!last.trim()||password.length<12||password!==confirm){setError(true);return;}
   setBusy(true);
   try{
     const {error}=await createClient().auth.signUp({email:email.trim(),password,options:{data:{first_name:first.trim(),last_name:last.trim(),user_type:"member",country_iso},emailRedirectTo:window.location.origin+"/api/auth/callback?locale="+locale}});
     if(error)throw error;
     setSent(true);setPassword("");setConfirm("");
   }catch{setError(true);}finally{setBusy(false);}
 }
 const field=(label:string,value:string,set:(v:string)=>void,type:string,autocomplete:string,maxLength?:number)=><label className="block text-sm font-semibold">{label}<input type={type} value={value} onChange={e=>set(e.target.value)} required maxLength={maxLength} minLength={type==="password"?12:undefined} autoComplete={autocomplete} className="mt-1 w-full rounded-lg border border-slate-300 p-3"/></label>;
 return <section className="mx-auto max-w-lg px-6 py-16">
   <div className="rounded-2xl border border-slate-200 bg-white p-7">
     <h1 className="text-2xl font-bold">{t.title}</h1><ReferralHint locale={locale}/>
     <p className="mt-3 text-sm text-slate-600">{t.note}</p>
     {!enabled?<p className="mt-4 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{t.pending}</p>:sent?<p role="status" className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-900">{t.success}</p>:<form onSubmit={submit} className="mt-6 space-y-4">
       {error&&<p role="alert" className="text-red-700">{t.error}</p>}
       {field(t.first,first,setFirst,"text","given-name",80)}{field(t.last,last,setLast,"text","family-name",80)}
       <label className="block text-sm font-semibold">{{fr:"Pays de résidence",en:"Country of residence",es:"País de residencia"}[locale]}<CountryPicker locale={locale} code required/></label>
       {field(t.email,email,setEmail,"email","email",254)}{field(t.password,password,setPassword,"password","new-password")}{field(t.confirm,confirm,setConfirm,"password","new-password")}
       <div className="text-sm"><a href={termsUrl!} target="_blank" rel="noopener noreferrer" className="text-blue-700 underline">{t.termsLink}</a> · <a href={privacyUrl!} target="_blank" rel="noopener noreferrer" className="text-blue-700 underline">{t.privacy}</a></div>
       <label className="flex items-start gap-2 text-sm"><input type="checkbox" required checked={terms} onChange={e=>setTerms(e.target.checked)}/>{t.terms}</label>
       <button disabled={busy} className="w-full rounded-lg bg-blue-700 p-3 font-semibold text-white disabled:opacity-50">{t.submit}</button>
     </form>}
     <Link href={"/"+locale+"/login"} className="mt-6 inline-block text-sm font-semibold text-blue-700">{t.login}</Link>
   </div>
 </section>;
}

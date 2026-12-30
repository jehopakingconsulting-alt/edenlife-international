"use client";

import CountryPicker from "@/components/CountryPicker";
import { useState, type FormEvent } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Mail, Phone, MapPin, Send, Building2, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

const addresses={"fr": "6205, Boul. Des Grandes-Prairies, suite 215-216, Saint-Léonard, QC H1P 1A2, Canada", "en": "6205, Boul. Des Grandes-Prairies, suite 215-216, Saint-Leonard, QC H1P 1A2, Canada", "es": "6205, Boul. Des Grandes-Prairies, suite 215-216, Saint-Leonard, QC H1P 1A2, Canadá"};
export default function ContactPage() {
  const t = useTranslations("contact");
  const locale = useLocale() as "fr"|"en"|"es";
  const [country,choose]=useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [error, setError] = useState("");
  const [form, setForm] = useState({ first_name: "", last_name: "", email: "", phone: "", subject: "", message: "", website: "" });

  const messages = {
    fr: { success: "Votre message a été transmis. Notre équipe pourra le traiter après activation du service de réception.", error: "Le message n’a pas pu être transmis. Veuillez réessayer ou nous contacter par téléphone ou par courriel.", sending: "Envoi en cours…" },
    en: { success: "Your message has been submitted. Our team can process it once the receiving service is active.", error: "Your message could not be submitted. Please try again or contact us by phone or email.", sending: "Sending…" },
    es: { success: "Su mensaje ha sido enviado. Nuestro equipo podrá procesarlo cuando el servicio de recepción esté activo.", error: "No se pudo enviar su mensaje. Inténtelo de nuevo o contáctenos por teléfono o correo electrónico.", sending: "Enviando…" },
  } as const;
  const copy = messages[locale as keyof typeof messages] ?? messages.fr;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setStatus("idle");
    setError("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({...form,country}),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || copy.error);
      setStatus("success");choose("");
      setForm({ first_name: "", last_name: "", email: "", phone: "", subject: "", message: "", website: "" });
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : copy.error);
    } finally {
      setSubmitting(false);
    }
  }

  const fieldClass = "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15";

  return (
    <main className="min-h-[70vh] bg-slate-50 px-6 py-16">
      <div className="mx-auto max-w-6xl">
        <header className="mx-auto mb-12 max-w-2xl text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-700"><Mail size={27}/></div>
          <p className="mt-5 text-xs font-bold uppercase tracking-[.2em] text-blue-700">EDENLIFE INTERNATIONAL</p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-[#082e5b]">{t("title")}</h1>
          <p className="mt-4 text-base leading-7 text-slate-600">{t("subtitle")}</p>
        </header>

        <div className="grid gap-8 lg:grid-cols-[1.2fr_.8fr]">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold text-slate-900">{t("send")}</h2>
            <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-slate-700">{t("first_name")} *
                  <input required maxLength={80} autoComplete="given-name" value={form.first_name} onChange={e=>setForm({...form,first_name:e.target.value})} className={fieldClass+" mt-2"}/>
                </label>
                <label className="block text-sm font-semibold text-slate-700">{t("last_name")} *
                  <input required maxLength={80} autoComplete="family-name" value={form.last_name} onChange={e=>setForm({...form,last_name:e.target.value})} className={fieldClass+" mt-2"}/>
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-slate-700">{t("email")} *
                  <input required type="email" maxLength={254} autoComplete="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} className={fieldClass+" mt-2"}/>
                </label>
                <label className="block text-sm font-semibold text-slate-700">{t("phone")}
                  <input type="tel" maxLength={40} autoComplete="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} className={fieldClass+" mt-2"}/>
                </label>
              </div>
              <label className="block text-sm font-semibold text-slate-700">{{fr:"Pays ou territoire concerné",en:"Country or territory concerned",es:"País o territorio correspondiente"}[locale]}
                <CountryPicker key={status==="success"?"sent":"entry"} locale={locale} code onPick={choose} required/>
              </label>
              <label className="block text-sm font-semibold text-slate-700">{t("subject")}
                <input maxLength={160} value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})} className={fieldClass+" mt-2"}/>
              </label>
              <label className="block text-sm font-semibold text-slate-700">{t("message")} *
                <textarea required minLength={10} maxLength={5000} rows={6} value={form.message} onChange={e=>setForm({...form,message:e.target.value})} className={fieldClass+" mt-2 resize-y"}/>
              </label>
              <div aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
                <label>Leave this field empty<input tabIndex={-1} autoComplete="off" value={form.website} onChange={e=>setForm({...form,website:e.target.value})}/></label>
              </div>
              {status === "success" && <p role="status" className="flex items-start gap-2 rounded-xl bg-green-50 p-4 text-sm text-green-800"><CheckCircle2 size={19} className="shrink-0"/>{copy.success}</p>}
              {status === "error" && <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-800"><AlertCircle size={19} className="shrink-0"/>{error || copy.error}</p>}
              {country&&status!=="success"&&<a className="block font-semibold text-blue-800 underline" href={"mailto:contact@edenlifeintl.org?subject="+encodeURIComponent("["+country+"] "+form.subject)+"&body="+encodeURIComponent([form.first_name+" "+form.last_name,form.email,form.phone,country,form.message].join("\n"))}>{{fr:"Préparer le courriel dans ma messagerie",en:"Draft an email in my email app",es:"Preparar el mensaje en mi correo"}[locale]}</a>}
              <button disabled={submitting} type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1267b1] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#0a4d8e] disabled:cursor-not-allowed disabled:opacity-60">
                {submitting ? <Loader2 className="animate-spin" size={18}/> : <Send size={17}/>}
                {submitting ? copy.sending : t("send")}
              </button>
            </form>
          </section>

          <aside className="space-y-5">
            <section className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
              <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900"><Building2 className="text-blue-700" size={22}/>{t("info")}</h2>
              <div className="mt-6 space-y-6">
                <div className="flex gap-3"><MapPin className="mt-1 shrink-0 text-blue-700" size={20}/><div><p className="text-sm font-semibold text-slate-800">{t("address")}</p><p className="mt-1 text-sm leading-6 text-slate-600">{addresses[locale]}</p></div></div>
                <div className="flex gap-3"><Phone className="mt-1 shrink-0 text-blue-700" size={20}/><div><p className="text-sm font-semibold text-slate-800">EDENLIFE International</p><a className="mt-1 block text-sm text-slate-600 hover:text-blue-700" href="tel:+15149706528">+1 514-970-6528</a><a className="mt-1 block text-sm text-slate-600 hover:text-blue-700" href="tel:+15149497884">+1 514-949-7884</a></div></div>
                <div className="flex gap-3"><Mail className="mt-1 shrink-0 text-blue-700" size={20}/><div><p className="text-sm font-semibold text-slate-800">{t("email")}</p><a className="mt-1 block text-sm text-slate-600 hover:text-blue-700" href="mailto:contact@edenlifeintl.org">contact@edenlifeintl.org</a></div></div>
              </div>
            </section>
            <section className="rounded-3xl bg-[#082e5b] p-7 text-white">
              <p className="text-xs font-bold uppercase tracking-[.18em] text-sky-200">EDENLIFE</p>
              <h2 className="mt-3 text-2xl font-extrabold">Modernité · Créativité · Productivité</h2>
              <p className="mt-3 text-sm leading-7 text-blue-100">Amener des moyens pour créer la richesse.</p>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}

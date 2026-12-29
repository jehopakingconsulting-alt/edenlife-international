"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { portalCopy } from "@/lib/portal/copy";
import type { Locale } from "@/lib/portal/access";
import PortalLogout from "./PortalLogout";

export default function MfaPanel({locale}: {locale: Locale}) {
  const t = portalCopy(locale);
  const [factor,setFactor] = useState<string | null>(null);
  const [qr,setQr] = useState("");
  const [setupKey,setSetupKey] = useState("");
  const [showSetupKey,setShowSetupKey] = useState(false);
  const [code,setCode] = useState("");
  const [busy,setBusy] = useState(true);
  const [error,setError] = useState(false);
  const [loaded,setLoaded] = useState(false);
  useEffect(() => {
    let current = true;
    (async () => {
      try {
        const { data, error } = await createClient().auth.mfa.listFactors();
        if (error) throw error;
        if (current) {
          setFactor(data.totp.find(f => f.status === "verified")?.id ?? null);
          setLoaded(true);
        }
      } catch { if (current) setError(true); }
      finally { if (current) setBusy(false); }
    })();
    return () => { current = false; };
  }, []);
  async function enroll() {
    setBusy(true); setError(false);
    try {
      const { data, error } = await createClient().auth.mfa.enroll({factorType:"totp",friendlyName:"EDENLIFE International"});
      if (error) throw error;
      setFactor(data.id); setQr(data.totp.qr_code);
      setSetupKey(data.totp.secret); setShowSetupKey(false);
    } catch { setError(true); }
    finally { setBusy(false); }
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!factor || !/^\d{6}$/.test(code)) return;
    setBusy(true);setError(false);
    try {
      const { error } = await createClient().auth.mfa.challengeAndVerify({ factorId: factor, code });
      if (error) throw error;
      setSetupKey(""); setQr(""); setCode(""); setShowSetupKey(false);
      window.location.assign("/"+locale+"/dashboard");
    } catch { setCode("");setError(true);setBusy(false); }
  }
  return <section className="mx-auto max-w-lg px-5 py-16">
    <div className="rounded-2xl border border-slate-200 bg-white p-7">
      <h1 className="text-2xl font-bold">{t.mfaTitle}</h1>
      <p className="mt-3 text-slate-600">{t.mfaBody}</p>
      {error && <p role="alert" className="mt-4 text-red-700">{t.mfaError}</p>}
      {!loaded && !error && <p role="status" className="mt-4">{t.mfaWait}</p>}
      {loaded && !factor && <button type="button" disabled={busy} onClick={enroll} className="mt-6 rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white disabled:opacity-50">{t.mfaEnroll}</button>}
      {qr && <div className="mt-6"><p className="text-sm">{t.mfaScan}</p><Image src={qr} alt={t.mfaScan} width={220} height={220} unoptimized className="mx-auto mt-4"/></div>}
      {setupKey && <div className="mt-4 rounded-lg border border-slate-200 p-3">
        <button type="button" aria-expanded={showSetupKey} aria-controls="mfa-setup-key" onClick={()=>setShowSetupKey(v=>!v)} className="text-sm font-semibold text-blue-700 underline">{showSetupKey?t.mfaHideKey:t.mfaShowKey}</button>
        {showSetupKey && <div id="mfa-setup-key" className="mt-2 space-y-2"><p className="text-sm text-slate-600">{t.mfaKeyWarning}</p><code className="block break-all select-all rounded-md bg-slate-100 p-2 text-sm">{setupKey}</code></div>}
      </div>}
      {factor && <form onSubmit={verify} className="mt-6 space-y-4">
        <label htmlFor="mfa-code" className="block font-semibold">{t.mfaCode}</label>
        <input id="mfa-code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,""))} className="w-full rounded-xl border border-slate-300 p-3 text-lg"/>
        <button type="submit" disabled={busy || code.length!==6} className="w-full rounded-xl bg-blue-700 px-5 py-3 font-bold text-white disabled:opacity-50">{t.mfaVerify}</button>
      </form>}
      <div className="mt-5"><PortalLogout locale={locale}/></div>
    </div>
  </section>;
}

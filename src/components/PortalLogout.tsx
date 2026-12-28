"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { portalCopy } from "@/lib/portal/copy";
import type { Locale } from "@/lib/portal/access";

export default function PortalLogout({ locale }: { locale: Locale }) {
  const t = portalCopy(locale);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return <div>
    <button type="button" disabled={busy} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold disabled:opacity-50"
      onClick={async () => {
        setBusy(true); setError(false);
        try {
          const { error } = await createClient().auth.signOut({ scope: "local" });
          if (error) throw error;
          window.location.assign("/" + locale);
        } catch { setError(true); setBusy(false); }
      }}>{t.logout}</button>
    {error && <p role="alert" className="mt-2 text-sm text-red-700">{t.unavailable}</p>}
  </div>;
}

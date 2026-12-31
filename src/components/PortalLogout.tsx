"use client";
import { LogOut } from "lucide-react";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { portalCopy } from "@/lib/portal/copy";
import type { Locale } from "@/lib/portal/access";

export default function PortalLogout({ locale, compact=false }: { locale: Locale; compact?: boolean }) {
  const t = portalCopy(locale);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return <div>
    <button type="button" disabled={busy} aria-busy={busy} className={compact?"flex w-full min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-red-700 hover:bg-red-50 focus-visible:bg-red-50 disabled:opacity-50":"rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold disabled:opacity-50"}
      onClick={async () => {
        setBusy(true); setError(false);
        try {
          const { error } = await createClient().auth.signOut({ scope: "local" });
          if (error) throw error;
          window.location.replace("/" + locale);
        } catch { setError(true); setBusy(false); }
      }}>{compact&&<LogOut size={17} aria-hidden/>}{t.logout}{busy&&"…"}</button>
    {error && <p role="alert" className="mt-2 text-sm text-red-700">{t.unavailable}</p>}
  </div>;
}

import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ShieldCheck, LockKeyhole } from "lucide-react";

const copy = {
  fr: {
    title: "Espace d’administration",
    status: "Accès administratif non activé",
    body: "La gestion des comptes, des dons, des projets et des contenus sera ouverte uniquement après la mise en place et la vérification des rôles, des autorisations serveur et des politiques de sécurité. Aucun tableau de bord fictif ni aucune donnée de démonstration ne sont présentés comme des données réelles.",
    back: "Retour à l’accueil",
    contact: "Contacter la direction",
  },
  en: {
    title: "Administration",
    status: "Administrative access is not enabled",
    body: "Account, donation, project and content management will open only after roles, server-side permissions and security policies have been implemented and verified. No mock dashboard or sample figures are presented as real data.",
    back: "Back to home",
    contact: "Contact leadership",
  },
  es: {
    title: "Administración",
    status: "El acceso administrativo no está habilitado",
    body: "La gestión de cuentas, donaciones, proyectos y contenidos se habilitará únicamente después de implementar y verificar los roles, permisos del servidor y políticas de seguridad. No se presentan paneles ficticios ni cifras de demostración como datos reales.",
    back: "Volver al inicio",
    contact: "Contactar con la dirección",
  },
} as const;

export default async function AdminPage() {
  const locale = await getLocale();
  const t = copy[locale as keyof typeof copy] ?? copy.fr;

  return (
    <main className="min-h-[70vh] bg-slate-50 px-6 py-20">
      <section className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
          <LockKeyhole size={30} />
        </div>
        <p className="mt-7 text-xs font-bold uppercase tracking-[.2em] text-blue-700">EDENLIFE INTERNATIONAL · SECURITY</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">{t.title}</h1>
        <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800">
          <ShieldCheck size={17} /> {t.status}
        </div>
        <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-slate-600">{t.body}</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link href="/" className="rounded-full bg-[#1267b1] px-6 py-3 text-sm font-bold text-white">{t.back}</Link>
          <Link href="/contact" className="rounded-full border border-slate-300 px-6 py-3 text-sm font-bold text-slate-700">{t.contact}</Link>
        </div>
      </section>
    </main>
  );
}

import mail from "@/lib/mailboxes.json";
import ReferralHint from "@/components/ReferralHint";
import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Users, ShieldCheck, Handshake, Globe2 } from "lucide-react";

const copy = {
  fr: {
    eyebrow: "RÉSEAU INTERNATIONAL EDENLIFE",
    title: "Un réseau d’ambassadeurs au service des communautés.",
    body: "Les ambassadeurs contribuent à faire connaître la mission, à mobiliser les compétences locales et à soutenir les initiatives de développement dans leurs territoires.",
    integrity: "Le répertoire nominatif et les classements publics seront activés après intégration du registre officiel, vérification des informations et consentement explicite des personnes concernées.",
    join: "Demander à rejoindre le réseau",
    partner: "Déjà ambassadeur ? Se connecter",
    subject: "Candidature ambassadeur EDENLIFE",
    application: "Les candidatures sont examinées par EDENLIFE. Envoyez votre demande par courriel ; aucun rôle n’est attribué automatiquement.",
    features: ["Représentation et mobilisation communautaire", "Transmission d’informations institutionnelles vérifiées", "Contribution aux projets et activités autorisés"],
  },
  en: {
    eyebrow: "EDENLIFE INTERNATIONAL NETWORK",
    title: "An ambassador network serving communities.",
    body: "Ambassadors help communicate the mission, mobilize local skills and support development initiatives in their communities.",
    integrity: "The named directory and public rankings will be enabled only after the official registry is integrated, information is verified and the people concerned have given explicit consent.",
    join: "Apply to join the network",
    partner: "Already an ambassador? Sign in",
    subject: "EDENLIFE ambassador application",
    application: "EDENLIFE reviews applications. Send your request by email; no role is granted automatically.",
    features: ["Community representation and mobilization", "Sharing verified institutional information", "Contributing to authorized projects and activities"],
  },
  es: {
    eyebrow: "RED INTERNACIONAL EDENLIFE",
    title: "Una red de embajadores al servicio de las comunidades.",
    body: "Los embajadores ayudan a difundir la misión, movilizar capacidades locales y apoyar iniciativas de desarrollo en sus comunidades.",
    integrity: "El directorio nominal y las clasificaciones públicas se habilitarán después de integrar el registro oficial, verificar la información y obtener el consentimiento explícito de las personas.",
    join: "Solicitar unirse a la red",
    partner: "¿Ya es embajador? Iniciar sesión",
    subject: "Candidatura de embajador EDENLIFE",
    application: "EDENLIFE revisa las candidaturas. Envíe su solicitud por correo; no se asigna ningún rol automáticamente.",
    features: ["Representación y movilización comunitaria", "Difusión de información institucional verificada", "Contribución a proyectos y actividades autorizados"],
  },
} as const;

export default async function AmbassadorsPage() {
  const locale = await getLocale();
  const t = copy[locale as keyof typeof copy] ?? copy.fr;

  return (
    <main className="min-h-[70vh] bg-slate-50">
      <section className="bg-[linear-gradient(120deg,#062b58,#1267b1)] px-6 py-20 text-white">
        <div className="mx-auto max-w-5xl">
          <p className="text-xs font-bold uppercase tracking-[.22em] text-sky-200">{t.eyebrow}</p>
          <h1 className="mt-5 max-w-4xl text-4xl font-extrabold leading-tight sm:text-6xl">{t.title}</h1><ReferralHint locale={locale}/>
          <p className="mt-7 max-w-3xl text-lg leading-8 text-blue-50">{t.body}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href={`mailto:${mail.adhesion}?subject=${encodeURIComponent(t.subject)}`} className="rounded-full bg-white px-6 py-3.5 text-sm font-bold text-[#07366d]">{t.join}</a>
            <Link href="/login" className="rounded-full border border-white/50 px-6 py-3.5 text-sm font-bold text-white">{t.partner}</Link>
          </div>
          <p className="mt-4 max-w-3xl text-sm leading-6 text-blue-100">{t.application}</p>
        </div>
      </section>
      <section className="mx-auto max-w-5xl px-6 py-16">
        <div className="grid gap-5 md:grid-cols-3">
          {t.features.map((feature, index) => {
            const Icon = [Users, Handshake, Globe2][index];
            return <article key={feature} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <Icon className="text-[#1267b1]" size={28} />
              <p className="mt-5 font-semibold leading-7 text-slate-800">{feature}</p>
            </article>;
          })}
        </div>
        <div className="mt-8 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-7 text-amber-950">
          <ShieldCheck className="mt-1 shrink-0" size={21} />
          <p>{t.integrity}</p>
        </div>
      </section>
    </main>
  );
}

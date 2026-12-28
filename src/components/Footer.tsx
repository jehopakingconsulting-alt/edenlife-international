import { useTranslations, useLocale } from "next-intl";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { Mail, Phone, MapPin } from "lucide-react";

const quickLinks = [
  { key: "home", href: "/" },
  { key: "about", href: "/#mission" },
  { key: "projects", href: "/projects" },
  { key: "blog", href: "/blog" },
  { key: "events", href: "/events" },
] as const;

export function Footer() {
  const t = useTranslations("footer");
  const nav = useTranslations("nav");
  const locale = useLocale();

  const participation = locale === "en" ? ["Become a member", "Become an ambassador", "Sign in"] : locale === "es" ? ["Ser miembro", "Ser embajador", "Iniciar sesión"] : ["Devenir membre", "Devenir ambassadeur", "Connexion"];

  const socialNotice =
    locale === "en"
      ? "Official social channels will be published here after verification."
      : locale === "es"
        ? "Los canales sociales oficiales se publicarán aquí después de su verificación."
        : "Les réseaux sociaux officiels seront publiés ici après vérification.";

  return (
    <footer className="bg-[#061f40] text-slate-200">
      <div className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid gap-12 md:grid-cols-4">
          <div>
            <div className="inline-block rounded-lg bg-white px-4 py-2">
              <Image src="/logo-edenlife.png" alt="EDENLIFE International" width={180} height={54} className="h-10 w-auto" />
            </div>
            <p className="mt-4 text-sm font-semibold text-sky-300">{t("slogan")}</p>
            <p className="mt-3 text-sm text-slate-300">{t("description")}</p>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">{t("quick_links")}</h3>
            <ul className="mt-4 space-y-2">
              {quickLinks.map(({ key, href }) => (
                <li key={key}>
                  <Link href={href} className="text-sm transition hover:text-sky-300">
                    {nav(key)}
                  </Link>
                </li>
              ))}
              <li><Link href="/register" className="text-sm transition hover:text-sky-300">{participation[0]}</Link></li>
              <li><Link href="/ambassadors" className="text-sm transition hover:text-sky-300">{participation[1]}</Link></li>
              <li><Link href="/login" className="text-sm transition hover:text-sky-300">{participation[2]}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">{t("contact_us")}</h3>
            <ul className="mt-4 space-y-3">
              <li className="flex items-start gap-2 text-sm">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                {t("address")}
              </li>
              <li className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 shrink-0 text-sky-300" />
                <a href="tel:+15149706528" className="hover:text-sky-300">+1 514-970-6528</a>
              </li>
              <li className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 shrink-0 text-sky-300" />
                <a href="tel:+15149497884" className="hover:text-sky-300">+1 514-949-7884</a>
              </li>
              <li className="flex items-center gap-2 text-sm">
                <Mail className="h-4 w-4 shrink-0 text-sky-300" />
                <a href="mailto:contact@edenlifeintl.org" className="hover:text-sky-300">contact@edenlifeintl.org</a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">{t("follow_us")}</h3>
            <p className="mt-4 max-w-xs text-sm leading-6 text-slate-300">{socialNotice}</p>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-6 py-6 text-center text-sm text-slate-400">
          &copy; {new Date().getFullYear()} EDENLIFE International. {t("rights")}
        </div>
      </div>
    </footer>
  );
}

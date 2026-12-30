"use client";

import { usePathname, useRouter } from "@/i18n/navigation";
import { useParams } from "next/navigation";
import { useTransition } from "react";

const localeLabels: Record<string, string> = {
  fr: "FR",
  en: "EN",
  es: "ES",
};

export function LanguageSwitcher({footer=false}:{footer?:boolean}={}) {
  const pathname = usePathname();
  const router = useRouter();
  const params = useParams();
  const [isPending, startTransition] = useTransition();
  const currentLocale = (params.locale as string) || "fr";

  function switchLocale(locale: string) {
    startTransition(() => {
      if (footer) {
        const target = new URL(window.location.href);
        target.pathname = target.pathname.replace(/^\/(fr|en|es)(?=\/|$)/, "/" + locale);
        if (target.href !== window.location.href) window.location.replace(target.href);
        return;
      }
      router.replace(pathname + window.location.search + window.location.hash, { locale: locale as "fr" | "en" | "es" });
    });
  }

  return (
    <div className="flex items-center gap-1 rounded-full border border-gray-200 dark:border-gray-700 px-1 py-0.5">
      {(["fr", "en", "es"] as const).map((locale) => (
        <button
          key={locale}
          type="button"
          aria-pressed={currentLocale === locale}
          title={{fr:"Français",en:"English",es:"Español"}[locale]}
          lang={locale}
          onClick={() => switchLocale(locale)}
          disabled={isPending}
          className={`min-h-10 min-w-8 px-1.5 py-2 text-xs sm:px-2 font-medium rounded-full transition-colors ${
            currentLocale === locale
              ? "bg-blue-600 text-white"
              : "text-gray-600 hover:text-blue-600"
          }`}
        >
          {localeLabels[locale]}
        </button>
      ))}
    </div>
  );
}

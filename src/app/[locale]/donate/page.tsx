"use client";

import DonationStories from "@/components/DonationStories";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import {
  Heart,
  CreditCard,
  Lock,
  GraduationCap,
  Stethoscope,
  Briefcase,
  TrendingUp,
  MessageSquare,
  EyeOff,
  FileText,
  Sparkles,
  Loader2,
} from "lucide-react";

const appeal = {
  fr: ["Donner, c’est", "ouvrir des portes.", "Votre don peut offrir du matériel scolaire à un enfant, des soins à une famille ou une formation à un jeune."],
  en: ["Your gift", "opens doors.", "You can help a child get school supplies, a family access health care or a young person learn a trade."],
  es: ["Su donación", "abre puertas.", "Puede ayudar a un niño a conseguir material escolar, a una familia a recibir atención médica o a un joven a aprender un oficio."],
};

const AMOUNTS = [10, 25, 50, 100, 250, 500];

export default function DonatePage() {
  const locale=useLocale();
  const [headline,accent,impact]=appeal[locale as keyof typeof appeal];
  const [failed,setFailed]=useState(false);
  const t = useTranslations("donate");
  const [frequency, setFrequency] = useState<"once" | "monthly">("once");
  const [selectedAmount, setSelectedAmount] = useState<number | null>(50);
  const [customAmount, setCustomAmount] = useState("");

  const [fund, setFund] = useState("general");
  const [message, setMessage] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [receipt, setReceipt] = useState(true);
  const [loading, setLoading] = useState(false);


  const activeAmount = selectedAmount ?? (Number(customAmount) || 0);

  async function handleDonate() {
    if (loading || activeAmount < 1) return;
    setFailed(false);
    try {
    setLoading(true);

    const res = await fetch("/api/donate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: activeAmount, locale,
        currency: "cad",
        frequency,
        fund,
        anonymous,
        message,
        receipt,
      }),
    });

    const data = await res.json();
    if (res.ok && data.url) {
      window.location.href = data.url;
    } else throw new Error();
    } catch {
      setFailed(true);setLoading(false);
    }
  }

  return (
    <section className="min-h-[calc(100vh-4rem)] bg-gray-50 pb-12 dark:bg-gray-950">
      <div className="mx-auto max-w-6xl px-3 pt-4 sm:px-6 sm:pt-6">
        <header className="relative isolate mb-5 overflow-hidden rounded-2xl bg-[#062749] text-white sm:mb-7 sm:rounded-3xl">
          <div className="relative h-40 sm:h-48 md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-[69%]">
            <Image src="/images/eli-education.webp" alt="" fill priority
              sizes="(min-width:1152px) 762px, (min-width:768px) 69vw, 100vw"
              className="object-cover object-[62%_38%] md:object-[49%_40%]" />
            <div aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,#062749,transparent_34%)] md:bg-[linear-gradient(90deg,#062749,#062749ed_12%,#06274980_27%,transparent_44%)]"/>
          </div>
          <div className="relative -mt-3 px-5 pb-6 md:mt-0 md:w-[54%] md:py-8 md:pl-8 lg:pl-11">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.16em]">
              <Heart size={16} fill="currentColor" aria-hidden className="text-amber-300"/>{t("title")}
            </div>
            <h1 className="my-3 text-[clamp(1.65rem,7vw,2.25rem)] font-extrabold leading-[1.07] tracking-tight md:text-[clamp(2rem,4.1vw,3rem)]">
              {headline} <span className="block text-amber-300">{accent}</span>
            </h1>
            <p className="max-w-[26rem] text-sm leading-6 text-sky-50 md:max-w-[90%] lg:max-w-[26rem] lg:text-base">{impact}</p>
          </div>
        </header>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Donation Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Frequency */}
            <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-6">
              <div className="flex rounded-lg bg-gray-100 dark:bg-gray-800 p-1 mb-6">
                <button
                  onClick={() => setFrequency("once")}
                  className={`flex-1 rounded-md py-2.5 text-sm font-semibold transition-colors ${
                    frequency === "once"
                      ? "bg-white dark:bg-gray-700 shadow-sm text-blue-600"
                      : "text-gray-500"
                  }`}
                >
                  {t("one_time")}
                </button>
                <button
                  onClick={() => setFrequency("monthly")}
                  className={`flex-1 rounded-md py-2.5 text-sm font-semibold transition-colors ${
                    frequency === "monthly"
                      ? "bg-white dark:bg-gray-700 shadow-sm text-blue-600"
                      : "text-gray-500"
                  }`}
                >
                  {t("monthly")}
                </button>
              </div>

              {/* Amount Selection */}
              <label className="block text-sm font-medium mb-3">
                {t("amount")} (CAD)
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-4">
                {AMOUNTS.map((amount) => (
                  <button
                    key={amount}
                    onClick={() => {
                      setSelectedAmount(amount);
                      setCustomAmount("");
                    }}
                    className={`rounded-lg py-3 text-sm font-semibold border-2 transition-colors ${
                      selectedAmount === amount
                        ? "border-blue-600 bg-blue-50 dark:bg-blue-900/20 text-blue-600"
                        : "border-gray-200 dark:border-gray-700 hover:border-blue-300"
                    }`}
                  >
                    ${amount}
                  </button>
                ))}
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium">
                  $
                </span>
                <input
                  type="number" min={1} step="0.01" aria-label={t("custom_amount")}
                  placeholder={t("custom_amount")}
                  value={customAmount}
                  onChange={(e) => {
                    setCustomAmount(e.target.value);
                    setSelectedAmount(null);
                  }}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent pl-8 pr-4 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
                />
              </div>
            </div>

            {/* Fund Allocation */}
            <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-6">
              <label className="block text-sm font-medium mb-3">
                {t("allocate")}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { key: "general", icon: Heart },
                  { key: "education_fund", icon: GraduationCap },
                  { key: "health_fund", icon: Stethoscope },
                  { key: "training_fund", icon: Briefcase },
                  { key: "development_fund", icon: TrendingUp },
                ].map(({ key, icon: Icon }) => (
                  <label
                    key={key}
                    className="flex items-center gap-3 rounded-lg border border-gray-200 dark:border-gray-700 px-4 py-3 cursor-pointer hover:border-blue-300 transition-colors has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50 dark:has-[:checked]:bg-blue-900/20"
                  >
                    <input
                      type="radio"
                      name="fund"
                      checked={fund === key}
                      onChange={() => setFund(key)}
                      className="accent-blue-600"
                    />
                    <Icon className="h-4 w-4 text-gray-400" />
                    <span className="text-sm">{t(key)}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Payment Method */}
            <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-6">
              <label className="block text-sm font-medium mb-3">
                {t("payment_method")}
              </label>
              <p className="flex items-center gap-3 text-sm"><CreditCard className="shrink-0"/>{{fr:"Saisissez vos informations de paiement sur la page Stripe.",en:"Enter payment details on the Stripe checkout page.",es:"Introduzca sus datos de pago en la página de Stripe."}[locale as "fr"|"en"|"es"]}</p>
            </div>

            {/* Options */}
            <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">
                  <MessageSquare className="inline h-4 w-4 mr-1 text-gray-400" />
                  {t("message")}
                </label>
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent px-4 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition resize-none"
                />
              </div>
              <div className="flex flex-col gap-3">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="accent-blue-600 rounded" />
                  <EyeOff className="h-4 w-4 text-gray-400" />
                  {t("anonymous")}
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={receipt} onChange={(e) => setReceipt(e.target.checked)} className="accent-blue-600 rounded" />
                  <FileText className="h-4 w-4 text-gray-400" />
                  {t("receipt")}
                </label>
              </div>
            </div>

            {failed&&<p role="alert" className="my-4 text-red-700">{{fr:"Paiement indisponible. Veuillez réessayer plus tard.",es:"Pago no disponible. Inténtelo más tarde.",en:"Payment unavailable. Please try again later."}[locale as "fr"|"en"|"es"]}</p>}
            <button
              onClick={handleDonate}
              disabled={loading || activeAmount < 1}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-4 text-base font-semibold text-white hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/20 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <Heart className="h-5 w-5" />
                  {t("donate_btn")} — ${activeAmount}{" "}
                  {frequency === "monthly" ? "/ mois" : ""}
                </>
              )}
            </button>
            <p className="text-center text-xs text-gray-400 flex items-center justify-center gap-1">
              <Lock className="h-3 w-3" /> {t("secure")}
            </p>
          </div>

          {/* Sidebar — Impact */}
          <div className="lg:col-span-1 space-y-6">
            {/* Impact */}
            <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-6">
              <h3 className="flex items-center gap-2 text-lg font-semibold mb-4">
                <Sparkles className="h-5 w-5 text-amber-500" />
                {t("impact_title")}
              </h3>
              <div className="space-y-4">
                {[
                  { amount: "$10", text: t("impact_1"), color: "bg-green-100 text-green-600 dark:bg-green-900/30" },
                  { amount: "$25", text: t("impact_2"), color: "bg-blue-100 text-blue-600 dark:bg-blue-900/30" },
                  { amount: "$100", text: t("impact_3"), color: "bg-purple-100 text-purple-600 dark:bg-purple-900/30" },
                  { amount: "$500", text: t("impact_4"), color: "bg-amber-100 text-amber-600 dark:bg-amber-900/30" },
                ].map((item) => (
                  <div key={item.amount} className="flex items-start gap-3">
                    <span
                      className={`shrink-0 rounded-lg px-2 py-1 text-xs font-bold ${item.color}`}
                    >
                      {item.amount}
                    </span>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {item.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Logo */}
            <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-sky-500 p-6 text-center text-white">
              <div className="inline-block rounded-xl bg-white px-4 py-2 mb-3">
                <Image
                  src="/logo-edenlife.png"
                  alt="EDENLIFE International"
                  width={79}
                  height={32}
                  className="h-8 w-auto"
                />
              </div>
              <p className="text-sm font-medium text-blue-100">
                {t("thank_you")}
              </p>
            </div>
            <DonationStories locale={locale as keyof typeof appeal} />
          </div>
        </div>
      </div>
    </section>
  );
}

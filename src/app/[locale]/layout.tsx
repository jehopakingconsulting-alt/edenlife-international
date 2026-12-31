import BackToTop from "@/components/BackToTop";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Inter, Manrope } from "next/font/google";
import "../globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AuthProvider } from "@/components/AuthProvider";
const inter=Inter({subsets:["latin"],variable:"--font-inter",display:"swap"});
const manrope=Manrope({subsets:["latin"],variable:"--font-manrope",display:"swap"});
export async function generateMetadata({params}:{params:Promise<{locale:string}>}):Promise<Metadata>{const {locale}=await params;const t=await getTranslations({locale,namespace:"meta"});return {title:t("title"),description:t("description"),applicationName:"EDENLIFE International",openGraph:{title:t("title"),description:t("description"),type:"website"}}}
export default async function LocaleLayout({children,params}:{children:React.ReactNode;params:Promise<{locale:string}>}){const {locale}=await params;return <html lang={locale} className={`${inter.variable} ${manrope.variable} h-full scroll-smooth`}><body className="min-h-full flex flex-col bg-white text-slate-900 font-sans antialiased"><NextIntlClientProvider><AuthProvider><Header/><main id="page-content" tabIndex={-1} className="flex-1 outline-none">{children}</main><Footer/><BackToTop/></AuthProvider></NextIntlClientProvider></body></html>}

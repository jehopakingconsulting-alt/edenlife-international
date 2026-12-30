import Link from "next/link";
import {redirect} from "next/navigation";
import {getPortalContext} from "@/lib/portal/server";
import {localeOf,portalPath} from "@/lib/portal/access";
import {PortalNotice} from "@/components/PortalShell";
import MediaCenter from "@/components/MediaCenter";

export const dynamic="force-dynamic";
export default async function MediaPage({params}:{params:Promise<{locale:string}>}){
 const locale=localeOf((await params).locale);
 const ctx=await getPortalContext();
 if(ctx.state==="visitor")redirect("/"+locale+"/login");
 if(ctx.state==="mfa")redirect("/"+locale+"/security");
 if(ctx.state!=="allowed")return <PortalNotice locale={locale} state={ctx.state}/>;
 const preview=process.env.VERCEL_ENV==="preview" &&
  process.env.VERCEL_GIT_COMMIT_REF==="v2/global-platform-preview" &&
  process.env.NEXT_PUBLIC_SUPABASE_URL==="https://qudimkxtwsckbggugvrn.supabase.co" &&
  process.env.EDENLIFE_DC08J==="enabled";
 const result=preview?await ctx.supabase.rpc("dc08j"):null;
 return <section className="mx-auto max-w-5xl px-4 py-10">
 <Link className="font-bold text-blue-900 underline" href={portalPath(locale,ctx.role)}>← {{fr:"Tableau de bord",es:"Panel",en:"Dashboard"}[locale]}</Link>
 {ctx.role==="administrator"||ctx.role==="executive_management"?<Link className="ml-4 font-bold underline" href={`/${locale}/dashboard/redaction`}>{{fr:"Rédaction",en:"Editorial desk",es:"Redacción"}[locale]} →</Link>:null}
 <MediaCenter key={ctx.userId} locale={locale} role={ctx.role} initial={result&&!result.error?result.data:null}/>
 </section>
}

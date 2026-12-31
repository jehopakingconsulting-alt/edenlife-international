import {identityPreview} from "@/lib/portal/dc08m";
import InstitutionDesk from "@/components/InstitutionDesk";
import {period,priorities} from "@/lib/portal/dc08k";
import PrivateFiles from "@/components/PrivateFiles";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { localeOf, portalPath, spaceByRole, canOpenSpace } from "@/lib/portal/access";
import { getPortalContext, loadDashboard } from "@/lib/portal/server";
import { portalCopy, roleDescription } from "@/lib/portal/copy";
import { PortalNotice, VisitorSpace } from "@/components/PortalShell";
import PortalLogout from "@/components/PortalLogout";
import { ProfileForm, DraftForm } from "@/components/PortalForms";
import { Catalogue, MemberRecords, InstitutionalWorkflow } from "@/components/DC07Panels";
import { publicCatalog, memberActivities, institutionalDetails } from "@/lib/portal/dc07-server";

export const dynamic = "force-dynamic";

export default async function SpacePage({ params,searchParams }: {params: Promise<{locale: string; space: string}>; searchParams: Promise<{month?:string;country?:string;profile?:string;draft?:string;activity?:string;workflow?:string;governance?:string}>}) {
  const p = await params;
  const locale = localeOf(p.locale);
  const t = portalCopy(locale);
  if (p.space === "visitor") return <><VisitorSpace locale={locale}/><div className="mx-auto max-w-6xl px-5 pb-12"><Catalogue locale={locale} data={await publicCatalog()}/></div></>;
  if (!Object.values(spaceByRole).includes(p.space)) notFound();
  const ctx = await getPortalContext();
  if (ctx.state === "visitor") redirect("/" + locale + "/login");
  if (ctx.state === "mfa") redirect("/" + locale + "/security");
  if (ctx.state !== "allowed") return <PortalNotice locale={locale} state={ctx.state}/>;
  if (!canOpenSpace(ctx.role,p.space)) notFound();
  const canReview=(await ctx.supabase.rpc("dc11_review")).data?.units?.length>0;
  const compliance=identityPreview()&&(await ctx.supabase.rpc("dc09d_register",{op:"access",p:{}})).data===true;
  const feedback=await searchParams;
  const [data,desk]=await Promise.all([loadDashboard(ctx),priorities(ctx,period(feedback.month),feedback.country)]);
  const advanced=ctx.role==="member"?<MemberRecords locale={locale} data={await memberActivities(ctx)} status={feedback.activity}/>:<InstitutionalWorkflow locale={locale} role={ctx.role} userId={ctx.userId} reports={data.reports} projects={data.projects} data={await institutionalDetails(ctx,data.projects.map(p=>p.id))} workflowStatus={feedback.workflow} governanceStatus={feedback.governance}/>;
  const name = [ctx.profile.firstName, ctx.profile.lastName].filter(Boolean).join(" ");
  const labels = [t.myDonations,t.myEvents,t.myCourses,t.myCertificates];
  return <section className="min-h-[65vh] bg-slate-50 px-3 py-6 sm:px-5 sm:py-10">
    <div className="mx-auto max-w-6xl min-w-0 space-y-7 [overflow-wrap:anywhere]">
      {canReview&&<Link href={"/"+locale+"/dashboard/adhesions"} className="block rounded-xl bg-sky-100 p-4 font-bold text-blue-950">{{fr:"Demandes d’adhésion",en:"Membership requests",es:"Solicitudes de afiliación"}[locale]} →</Link>}
      <div className="rounded-3xl bg-[#07366d] p-4 text-white sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div><p className="font-semibold text-sky-200">{t[ctx.role]}</p>
            <h1 className="mt-2 text-3xl font-bold">{t.welcome}{name ? ", " + name : ""}</h1></div>
          <div className="rounded-xl bg-white p-1 text-slate-800"><PortalLogout locale={locale}/></div>
        </div>
        <p className="mt-5 max-w-3xl text-blue-100">{roleDescription(locale,ctx.role)}</p>
        <Link href={"/"+locale+"/store"} className="mr-6 mt-3 inline-block rounded-full bg-amber-300 px-4 py-2 font-bold text-blue-950">ELI STORE →</Link>
        {compliance&&<Link href={"/"+locale+"/dashboard/compliance"} className="mr-6 mt-3 inline-block font-bold text-sky-100 underline">{{fr:"Gouvernance et conformité",en:"Governance and compliance",es:"Gobernanza y cumplimiento"}[locale]}</Link>}
        {identityPreview()&&<Link href={"/"+locale+"/dashboard/academy"} className="mr-6 mt-3 inline-block font-bold text-sky-100 underline">EDENLIFE Academy</Link>}
        {identityPreview()&&<Link className="mt-3 inline-block font-bold text-sky-100 underline" href={"/"+locale+"/dashboard/recruitment"}>{{fr:"Recrutement et intégration",en:"Recruitment and onboarding",es:"Selección e incorporación"}[locale]}</Link>}
      </div>
      <InstitutionDesk locale={locale} data={desk}/>
      <div>
        <h2 className="mb-4 text-xl font-bold">{t.own}</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {labels.map((label,i) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-5">
            <p className="text-sm font-semibold text-slate-600">{label}</p>
            <p className="mt-2 text-3xl font-bold text-[#07366d]">{data.counts[i] ?? "—"}</p>
          </div>)}
        </div>
        {data.counts.some(c => c === null) && <p role="status" className="mt-2 text-sm text-amber-800">{t.scopeError}</p>}
      </div>
      {ctx.role !== "member" && <div className="grid gap-5 lg:grid-cols-1">
        <article className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-xl font-bold">{t.assigned}</h2>
          {data.scopeError ? <p role="alert" className="text-amber-800">{t.scopeError}</p> : data.projects.length === 0 ?
           <p className="text-slate-600">{t.empty}</p> : <ul className="divide-y divide-slate-100">{data.projects.map(p => <li key={p.id} className="py-3"><p className="font-semibold">{p.title}</p><p className="text-sm text-slate-600">{p.status}</p></li>)}</ul>}
        </article>
        <p className="text-sm text-slate-600 lg:col-span-2">{t.limited}</p>
      </div>}
      {advanced}
      <PrivateFiles locale={locale} folder="profile"/>
      <ProfileForm locale={locale} profile={ctx.profile} status={feedback.profile}/>
      {ctx.role==="ambassador"&&!data.scopeError&&data.projects.length>0&&<DraftForm locale={locale} projects={data.projects} status={feedback.draft}/>}
      {ctx.role==="ambassador"&&<PrivateFiles locale={locale} folder="mission"/>}
      <div className="flex flex-wrap gap-4 text-sm font-semibold text-blue-700">
        <Link href={"/"+locale+"/events"}>{t.events}</Link>
        <Link href={"/"+locale+"/elearning"}>{t.learning}</Link>
        <Link href={portalPath(locale,ctx.role)}>{t[ctx.role]}</Link>
      </div>

    </div>
  </section>;
}

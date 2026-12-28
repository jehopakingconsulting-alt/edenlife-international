import { redirect } from "next/navigation";
import { localeOf, portalPath } from "@/lib/portal/access";
import { getPortalContext } from "@/lib/portal/server";
import { PortalNotice } from "@/components/PortalShell";

export const dynamic = "force-dynamic";
export default async function DashboardPage({ params }: { params: Promise<{locale: string}> }) {
  const locale = localeOf((await params).locale);
  const ctx = await getPortalContext();
  if (ctx.state === "visitor") redirect("/" + locale + "/login");
  if (ctx.state === "mfa") redirect("/" + locale + "/security");
  if (ctx.state !== "allowed") return <PortalNotice locale={locale} state={ctx.state}/>;
  redirect(portalPath(locale, ctx.role));
}

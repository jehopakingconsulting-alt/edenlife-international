import { redirect } from "next/navigation";
import { localeOf, portalPath } from "@/lib/portal/access";
import { getPortalContext } from "@/lib/portal/server";
import { PortalNotice } from "@/components/PortalShell";
import MfaPanel from "@/components/MfaPanel";

export const dynamic = "force-dynamic";
export default async function SecurityPage({ params }: {params: Promise<{locale:string}>}) {
  const locale = localeOf((await params).locale);
  const ctx = await getPortalContext();
  if (ctx.state === "visitor") redirect("/" + locale + "/login");
  if (ctx.state === "allowed") redirect(portalPath(locale,ctx.role));
  if (ctx.state !== "mfa") return <PortalNotice locale={locale} state={ctx.state}/>;
  return <MfaPanel locale={locale}/>;
}

import "server-only";
import {countries} from "./countries";
import { createClient } from "@/lib/supabase/server";
import { accountDecision, isRole, needsMfa } from "./access";

export async function getPortalContext() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return { state: "unavailable" as const };
  }
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (!user) {
      return { state: authError && authError.name !== "AuthSessionMissingError" ? "unavailable" as const : "visitor" as const };
    }
    if (authError) return { state: "unavailable" as const };
    const [profile, access] = await Promise.all([
      supabase.from("profiles").select("id,first_name,last_name,status,points,phone,city,country").eq("id", user.id).maybeSingle(),
      supabase.from("account_access").select("user_id,role").eq("user_id", user.id).maybeSingle(),
    ]);
    if (profile.error || access.error) return { state: "unavailable" as const };
    const role = access.data?.role;
    let aal: string | null = null;
    if (isRole(role) && needsMfa(role) && profile.data?.status === "active") {
      const { data, error } = await supabase.auth.getClaims();
      if (error || data?.claims.sub !== user.id) return { state: "unavailable" as const };
      aal = typeof data.claims.aal === "string" ? data.claims.aal : null;
    }
    const decision = accountDecision({
      userId: user.id, profileId: profile.data?.id, accessUserId: access.data?.user_id,
      status: profile.data?.status, role, aal,
    });
    if (decision.state !== "allowed") return { state: decision.state };
    return {
      state: "allowed" as const, role: decision.role, userId: user.id,
      profile: { firstName: String(profile.data?.first_name ?? ""), lastName: String(profile.data?.last_name ?? ""), points: Number(profile.data?.points ?? 0), phone: String(profile.data?.phone ?? ""), city: String(profile.data?.city ?? ""), country: String(profile.data?.country ?? countries.find(r=>r[0]===user.user_metadata?.country_iso)?.[2] ?? "") },
      supabase,
    };
  } catch {
    return { state: "unavailable" as const };
  }
}

type Allowed = Extract<Awaited<ReturnType<typeof getPortalContext>>, { state: "allowed" }>;
export async function loadDashboard(ctx: Allowed) {
  const { supabase, userId, role } = ctx;
  // Perform only user-scoped queries through the signed-in client; RLS remains authoritative.
  const [donations, events, courses, certificates] = await Promise.all([
    supabase.from("donations").select("id", { count: "exact", head: true }).eq("user_id", userId),
    supabase.from("event_registrations").select("id", { count: "exact", head: true }).eq("user_id", userId),
    supabase.from("enrollments").select("id", { count: "exact", head: true }).eq("user_id", userId),
    supabase.from("certificates").select("id", { count: "exact", head: true }).eq("user_id", userId),
  ]);
  const counts = [donations, events, courses, certificates].map(r => r.error ? null : r.count);
  if (role === "member") return { counts, projects: [], reports: [], scopeError: false };
  const assignments = await supabase.from("project_assignments").select("project_id").eq("user_id", userId).order("project_id").limit(25);
  if (assignments.error) return { counts, projects: [], reports: [], scopeError: true };
  const ids = (assignments.data ?? []).map(a => String(a.project_id));
  if (!ids.length) return { counts, projects: [], reports: [], scopeError: false };
  const [projects, reports] = await Promise.all([
    supabase.from("projects").select("id,title,status").in("id", ids).order("title"),
    supabase.from("mission_reports").select("id,project_id,title,body,author_id,status,updated_at,workflow_version,decision_reason").in("project_id", ids).order("updated_at", { ascending: false }).limit(25),
  ]);
  return { counts, projects: projects.data ?? [], reports: reports.data ?? [], scopeError: Boolean(projects.error || reports.error) };
}

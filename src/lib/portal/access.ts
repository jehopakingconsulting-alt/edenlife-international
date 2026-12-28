export const roles = ["member", "ambassador", "coordinator", "administrator", "executive_management"] as const;
export type Role = (typeof roles)[number];
export type Locale = "fr" | "en" | "es";
export const spaceByRole: Record<Role, string> = {
  member: "member",
  ambassador: "ambassador",
  coordinator: "coordinator",
  administrator: "administrator",
  executive_management: "executive",
};
export function localeOf(value: string | null | undefined): Locale {
  return value === "en" || value === "es" ? value : "fr";
}
export function isRole(value: unknown): value is Role {
  return typeof value === "string" && roles.some(role => role === value);
}
export function needsMfa(role: Role): boolean {
  return role !== "member";
}
export function accountDecision(input: {
  userId: string | null;
  profileId?: unknown;
  accessUserId?: unknown;
  status?: unknown;
  role?: unknown;
  aal?: unknown;
}): { state: "visitor" | "blocked" | "mfa" } | { state: "allowed"; role: Role } {
  if (!input.userId) return { state: "visitor" };
  if (input.profileId !== input.userId || input.accessUserId !== input.userId ||
    input.status !== "active" || !isRole(input.role)) return { state: "blocked" };
  if (needsMfa(input.role) && input.aal !== "aal2") return { state: "mfa" };
  return { state: "allowed", role: input.role };
}
export function portalPath(locale: Locale, role: Role) {
  return "/" + locale + "/dashboard/" + spaceByRole[role];
}
// A callback accepts only a known locale and a known institutional destination.
export function callbackPath(locale: string | null, purpose: string | null) {
  return "/" + localeOf(locale) + (purpose === "recovery" ? "/reset-password" : "/dashboard");
}
export function canOpenSpace(role: Role, space: string): boolean {
  return spaceByRole[role] === space;
}

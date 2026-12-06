import data from "../../../data/hiring.json";
import { ROLE_FAMILIES } from "@/lib/vocab";
import { HiringFileSchema, type CompanyHiring, type OpenRole } from "@/types/hiring";

export type { CompanyHiring, OpenRole } from "@/types/hiring";

const file = HiringFileSchema.parse(data);
const byCompany = new Map(file.companies.map((h) => [h.companyId, h]));

/** Links that aren't a careers page: email addresses, LinkedIn and form builders. */
const NOT_A_CAREERS_PAGE = /^mailto:|linkedin\.com|forms\.gle|docs\.google\.com\/forms|forms\.office\.com|typeform\.com/i;

/** Result of the last `npx tsx scripts/fetch-hiring.ts` run for one company, if it was checked. */
export function hiringFor(companyId: string): CompanyHiring | null {
  const h = byCompany.get(companyId);
  if (!h) return null;
  if (h.careersUrl && NOT_A_CAREERS_PAGE.test(h.careersUrl)) return { ...h, careersUrl: null, roles: [] };
  return { ...h, roles: h.roles.filter((r) => !NOT_A_CAREERS_PAGE.test(r.url)) };
}

export function hiringSummary() {
  const counts: Record<CompanyHiring["status"], number> = {
    roles_listed: 0,
    careers_page: 0,
    careers_page_other_board: 0,
    no_careers_link: 0,
    no_site: 0,
    blocked_by_robots: 0,
  };
  for (const h of file.companies) counts[h.status]++;
  return {
    generatedAt: file.generatedAt,
    checked: file.companies.length,
    counts,
    roles: file.companies.reduce((s, h) => s + h.roles.length, 0),
  };
}

export type RoleMatch = { role: OpenRole; strength: "exact" | "near" };

/**
 * Finds the open role that best fits what the user is looking for.
 * exact: the title contains the target role or one of its family phrases ("data engineering").
 * near: the title shares the role's head noun ("analyst", "engineer") and one more word of it.
 */
export function matchOpenRoles(roles: OpenRole[], targetRoles: string[]): RoleMatch | null {
  let near: RoleMatch | null = null;
  for (const target of targetRoles) {
    const t = target.toLowerCase().trim();
    if (!t) continue;
    const phrases = [t, ...(ROLE_FAMILIES[target] ?? []).filter((f) => f.includes(" "))];
    const words = t.split(/\s+/);
    const head = words[words.length - 1];
    for (const role of roles) {
      const title = role.title.toLowerCase();
      if (phrases.some((p) => title.includes(p))) return { role, strength: "exact" };
      if (!near && head.length > 3 && title.includes(head) && (words.length === 1 || words.slice(0, -1).some((w) => w.length > 2 && title.includes(w)))) {
        near = { role, strength: "near" };
      }
    }
  }
  return near;
}

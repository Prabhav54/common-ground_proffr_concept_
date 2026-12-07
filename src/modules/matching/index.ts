import type { ProfileFacts } from "@/types/profile";
import { buildContext, scoreCandidate } from "./score";
import type { MatchCompany, MatchPerson, MatchResult } from "./types";

export type { MatchCompany, MatchPerson, MatchReason, MatchResult, ReasonKind } from "./types";
export { WEIGHTS, scoreCandidate, buildContext } from "./score";
export { likelyRoles } from "./roles";

const SAME_COMPANY_PENALTY = 10;
const TECH_ROLE = /engineer|developer|data|machine learning|\bml\b|devops|scientist|sre|architect/i;

/** Higher is a better first contact for this kind of role. */
function contactRank(role: string, technical: boolean): number {
  const r = role.toLowerCase();
  const isCto = /\bcto\b|technology|engineering|tech/.test(r);
  const isCeo = /\bceo\b|chief executive|managing director/.test(r);
  if (technical) return isCto ? 2 : isCeo ? 1 : 0;
  return isCeo ? 2 : isCto ? 0 : 1;
}

/**
 * Scores every founder against the profile. Companies whose founders are not
 * researched yet still get a company-level row (personId = null) so they can
 * be shown, but they can never outrank a person with a real shared fact.
 */
export function rankPeople(
  profile: ProfileFacts,
  companies: MatchCompany[],
  people: MatchPerson[],
): MatchResult[] {
  const ctx = buildContext(profile, companies);
  const byCompany = new Map<string, MatchPerson[]>();
  for (const p of people) byCompany.set(p.companyId, [...(byCompany.get(p.companyId) ?? []), p]);

  const technical = profile.targetRoles.some((r) => TECH_ROLE.test(r));
  const results: (MatchResult & { order: number })[] = [];
  for (const company of companies) {
    const founders = byCompany.get(company.id) ?? [];
    if (founders.length === 0) results.push({ ...scoreCandidate(profile, company, undefined, ctx), order: 0 });
    // Who to write to first at each company: the CTO for technical roles, the CEO otherwise.
    const ranked = founders
      .map((person) => ({ person, result: scoreCandidate(profile, company, person, ctx) }))
      .sort((a, b) => b.result.score - a.result.score || contactRank(b.person.role, technical) - contactRank(a.person.role, technical));
    ranked.forEach(({ result }, order) => results.push({ ...result, order }));
  }

  // A second founder from the same startup drops a few places, so the top of the list
  // spans different companies instead of repeating one (a light form of MMR re-ranking).
  const adjusted = (r: (typeof results)[number]) => r.score - r.order * SAME_COMPANY_PENALTY;
  return results
    .sort(
      (a, b) =>
        adjusted(b) - adjusted(a) ||
        b.score - a.score ||
        Number(b.personId !== null) - Number(a.personId !== null) ||
        (a.personId ?? a.companyId).localeCompare(b.personId ?? b.companyId),
    )
    .map(({ order: _order, ...r }) => r);
}

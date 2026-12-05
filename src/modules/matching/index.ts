import type { ProfileFacts } from "@/types/profile";
import { buildContext, scoreCandidate } from "./score";
import type { MatchCompany, MatchPerson, MatchResult } from "./types";

export type { MatchCompany, MatchPerson, MatchReason, MatchResult, ReasonKind } from "./types";
export { WEIGHTS, scoreCandidate, buildContext } from "./score";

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

  const results: MatchResult[] = [];
  for (const company of companies) {
    const founders = byCompany.get(company.id) ?? [];
    if (founders.length === 0) results.push(scoreCandidate(profile, company, undefined, ctx));
    for (const person of founders) results.push(scoreCandidate(profile, company, person, ctx));
  }

  return results.sort(
    (a, b) =>
      b.score - a.score ||
      Number(b.personId !== null) - Number(a.personId !== null) ||
      (a.personId ?? a.companyId).localeCompare(b.personId ?? b.companyId),
  );
}

import { eq, isNotNull } from "drizzle-orm";
import { db, schema } from "@/db/client";
import type { CompanyRow, PersonRow } from "@/db/schema";
import { hiringFor } from "@/modules/hiring";
import { rankPeople, type MatchResult } from "@/modules/matching";
import { emptyProfile, type ProfileFacts } from "@/types/profile";
import { checkDomain, scoreCandidates, type DomainCheck, type PersonVerification } from "@/modules/email-verifier";

export type DirectoryRow = {
  rank: number;
  score: number;
  reasons: MatchResult["reasons"];
  company: CompanyRow;
  person: PersonRow | null;
};

export async function loadDirectory() {
  const [companies, people] = await Promise.all([db.select().from(schema.companies), db.select().from(schema.people)]);
  return { companies, people };
}

/** Ranks every founder for a profile. With no profile yet, everyone scores 0 and the list is alphabetical. */
export async function rankDirectory(profile: ProfileFacts | null): Promise<DirectoryRow[]> {
  const { companies, people } = await loadDirectory();
  const companyById = new Map(companies.map((c) => [c.id, c]));
  const personById = new Map(people.map((p) => [p.id, p]));
  const withRoles = companies.map((c) => ({ ...c, openRoles: hiringFor(c.id)?.roles.map((r) => ({ title: r.title, url: r.url })) }));
  const results = rankPeople(profile ?? emptyProfile(), withRoles, people);
  // Rank counts founders only; company-only rows (founder not researched) get 0.
  let n = 0;
  return results.map((r) => ({
    rank: r.personId ? ++n : 0,
    score: r.score,
    reasons: r.reasons,
    company: companyById.get(r.companyId)!,
    person: r.personId ? personById.get(r.personId)! : null,
  }));
}

export async function getPersonWithCompany(personId: string) {
  const person = await db.query.people.findFirst({ where: eq(schema.people.id, personId) });
  if (!person) return null;
  const company = await db.query.companies.findFirst({ where: eq(schema.companies.id, person.companyId) });
  if (!company) return null;
  const colleagues = await db.query.people.findMany({ where: eq(schema.people.companyId, company.id) });
  return { person, company, colleagues: colleagues.filter((c) => c.id !== person.id) };
}

/** The match for one person, computed against the full corpus so scores agree with Discover. */
export async function matchForPerson(profile: ProfileFacts | null, personId: string) {
  const rows = await rankDirectory(profile);
  return rows.find((r) => r.person?.id === personId) ?? null;
}

export async function companyDomains(): Promise<string[]> {
  const rows = await db.select({ domain: schema.companies.domain }).from(schema.companies).where(isNotNull(schema.companies.domain));
  return rows.map((r) => r.domain!).filter(Boolean);
}

const CHECK_TTL_MS = 24 * 60 * 60 * 1000;

/** DNS results are cached per domain for a day so the dossier page stays fast. */
export async function cachedDomainCheck(domain: string, fresh = false): Promise<DomainCheck> {
  if (!fresh) {
    const row = await db.query.emailChecks.findFirst({ where: eq(schema.emailChecks.domain, domain) });
    if (row && Date.now() - new Date(row.checkedAt).getTime() < CHECK_TTL_MS) return row.result as DomainCheck;
  }
  const result = await checkDomain(domain);
  if (result.lookup !== "error") {
    await db
      .insert(schema.emailChecks)
      .values({ domain, result, checkedAt: result.checkedAt })
      .onConflictDoUpdate({ target: schema.emailChecks.domain, set: { result, checkedAt: result.checkedAt } });
  }
  return result;
}

export async function verifyPersonEmail(
  person: Pick<PersonRow, "name">,
  domain: string,
  opts: { fresh?: boolean; evidence?: { email: string; name: string }[] } = {},
): Promise<PersonVerification> {
  const check = await cachedDomainCheck(domain, opts.fresh);
  return scoreCandidates(person.name, check, opts.evidence ?? []);
}

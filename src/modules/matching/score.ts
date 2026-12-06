import type { ProfileFacts } from "@/types/profile";
import { ROLE_FAMILIES, SECTOR_KEYWORDS, matchInstitution, normalizeOrg } from "@/lib/vocab";
import { buildIdf, cosine, tokenize, topSharedTerms, vectorize, type Idf } from "./tfidf";
import { matchOpenRoles } from "@/modules/hiring";
import type { MatchCompany, MatchPerson, MatchReason, MatchResult } from "./types";

/**
 * Points per signal. They add up to 100, so a score reads as "share of the
 * possible overlap". Personal ties (school, employer) weigh most because they
 * make the best opening line in a cold email.
 */
export const WEIGHTS = {
  school: 25,
  schoolNetwork: 8,
  company: 20,
  domainWork: 15,
  roleFit: 12,
  hiring: 10,
  sector: 5,
  stage: 3,
  city: 3,
  text: 7,
} as const;

/** Cosine at which the text signal gives full points; typical strong matches sit around here. */
const TEXT_FULL_AT = 0.25;

export function profileDocument(p: ProfileFacts): string {
  return [
    p.headline,
    ...p.experience.map((e) => `${e.role ?? ""} ${e.company}`),
    ...p.projects.map((pr) => `${pr.name} ${pr.summary ?? ""}`),
    p.skills.join(" "),
    p.targetRoles.join(" "),
    p.interests.join(" "),
  ].join(" ");
}

export function companyDocument(c: MatchCompany, person?: MatchPerson): string {
  return [
    c.product,
    c.hook,
    c.teardownIdea,
    c.milestones.join(" "),
    c.bestFitRole,
    person ? [person.role, ...person.priorCompanies, ...person.notable].join(" ") : "",
  ].join(" ");
}

export type ScoringContext = { idf: Idf; profileText: string };

export function buildContext(profile: ProfileFacts, companies: MatchCompany[]): ScoringContext {
  const profileText = profileDocument(profile);
  const docs = [tokenize(profileText), ...companies.map((c) => tokenize(companyDocument(c)))];
  return { idf: buildIdf(docs), profileText };
}

function schoolReasons(profile: ProfileFacts, person: MatchPerson): MatchReason[] {
  const mine = profile.education
    .map((e) => ({ fact: e, inst: matchInstitution(e.institution) }))
    .filter((x) => x.inst);
  const theirs = person.education.map((e) => matchInstitution(e)).filter((x) => x !== undefined);

  for (const m of mine) {
    // "IIT" alone names a family, not a campus: it can only be a network tie.
    const same = m.inst!.generic ? undefined : theirs.find((t) => t.id === m.inst!.id && !t.generic);
    if (same) {
      return [{
        kind: "school",
        label: same.name,
        detail: `You: ${[m.fact.degree, m.fact.years].filter(Boolean).join(", ") || "studied"} at ${same.name}. ${person.name.split(" ")[0]} also studied there.`,
        points: WEIGHTS.school,
      }];
    }
  }
  for (const m of mine) {
    const sameFamily = theirs.find((t) => t.family && t.family === m.inst!.family);
    if (sameFamily) {
      return [{
        kind: "school_network",
        label: `${m.inst!.family!.toUpperCase()} network`,
        detail: `You studied at ${m.inst!.name}; ${person.name.split(" ")[0]} studied at ${sameFamily.name}.`,
        points: WEIGHTS.schoolNetwork,
      }];
    }
  }
  return [];
}

function companyReasons(profile: ProfileFacts, person: MatchPerson, company: MatchCompany): MatchReason[] {
  const theirs = person.priorCompanies.map((p) => ({ raw: p, norm: normalizeOrg(p) })).filter((p) => p.norm);
  for (const exp of profile.experience) {
    const norm = normalizeOrg(exp.company);
    if (!norm) continue;
    const hit = theirs.find((t) => t.norm === norm || t.norm.split(" ")[0] === norm.split(" ")[0]);
    if (hit) {
      return [{
        kind: "company",
        label: `Both at ${exp.company}`,
        detail: `You worked at ${exp.company}${exp.role ? ` as ${exp.role}` : ""}; ${person.name.split(" ")[0]} worked at ${hit.raw}.`,
        points: WEIGHTS.company,
      }];
    }
    if (normalizeOrg(company.name) === norm) {
      return [{
        kind: "company",
        label: `You worked at ${company.name}`,
        detail: `You worked at ${exp.company}${exp.role ? ` as ${exp.role}` : ""}.`,
        points: WEIGHTS.company,
      }];
    }
  }
  return [];
}

function domainWorkReason(profile: ProfileFacts, company: MatchCompany): MatchReason[] {
  const keywords = SECTOR_KEYWORDS[company.sector] ?? [];
  const work = [
    ...profile.projects.map((p) => ({ name: p.name, text: `${p.name} ${p.summary ?? ""}` })),
    ...profile.experience.map((e) => ({ name: `${e.role ?? "Work"} at ${e.company}`, text: `${e.role ?? ""} ${e.company}` })),
  ];
  for (const w of work) {
    const lower = w.text.toLowerCase();
    const kw = keywords.find((k) => new RegExp(`(^|[^a-z])${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`).test(lower));
    if (kw) {
      return [{
        kind: "domain_work",
        label: `Built in ${company.sector}`,
        detail: `Your "${w.name}" touches ${kw}, which is ${company.name}'s space (${company.sector}).`,
        points: WEIGHTS.domainWork,
      }];
    }
  }
  return [];
}

function roleFitReason(profile: ProfileFacts, company: MatchCompany): MatchReason[] {
  const family = ROLE_FAMILIES[company.bestFitRole];
  if (!family) return [];
  const wanted = profile.targetRoles.map((r) => r.toLowerCase());
  const exact = wanted.find((r) => r === company.bestFitRole.toLowerCase());
  const near = exact ?? wanted.find((r) => family.some((f) => r.includes(f) || f.includes(r)));
  if (!near) return [];
  return [{
    kind: "role_fit",
    label: company.bestFitRole,
    detail: `You are targeting ${near}; ${company.name} is a fit for a ${company.bestFitRole} role.`,
    points: exact ? WEIGHTS.roleFit : Math.round(WEIGHTS.roleFit * 0.6),
  }];
}

/** An open role on their careers page that fits what you are looking for. */
function hiringReason(profile: ProfileFacts, company: MatchCompany): MatchReason[] {
  if (!company.openRoles?.length) return [];
  const m = matchOpenRoles(company.openRoles.map((r) => ({ ...r, location: null, team: null })), profile.targetRoles);
  if (!m) return [];
  return [{
    kind: "hiring",
    label: `Hiring: ${m.role.title}`,
    detail: `${company.name}'s careers page lists "${m.role.title}", close to the ${profile.targetRoles.join(" / ")} role you want.`,
    points: m.strength === "exact" ? WEIGHTS.hiring : Math.round(WEIGHTS.hiring * 0.6),
    source: m.role.url,
  }];
}

function preferenceReasons(profile: ProfileFacts, company: MatchCompany): MatchReason[] {
  const out: MatchReason[] = [];
  if (profile.preferredSectors.includes(company.sector)) {
    out.push({ kind: "sector", label: company.sector, detail: `${company.sector} is one of your preferred sectors.`, points: WEIGHTS.sector });
  }
  if (profile.preferredStages.includes(company.stage)) {
    out.push({ kind: "stage", label: company.stage, detail: `${company.stage} matches the stage you asked for.`, points: WEIGHTS.stage });
  }
  const city = company.city;
  if (city) {
    const cities = [...profile.preferredCities, profile.hometown].filter(Boolean).map((c) => c.toLowerCase());
    if (cities.some((c) => city.toLowerCase().includes(c) || c.includes(city.toLowerCase()))) {
      out.push({ kind: "city", label: city, detail: `${company.name} is based in ${city}, one of your cities.`, points: WEIGHTS.city });
    }
  }
  return out;
}

function textReason(ctx: ScoringContext, company: MatchCompany, person?: MatchPerson): MatchReason[] {
  const a = vectorize(tokenize(ctx.profileText), ctx.idf);
  const b = vectorize(tokenize(companyDocument(company, person)), ctx.idf);
  const sim = cosine(a, b);
  const points = Math.round(Math.min(1, sim / TEXT_FULL_AT) * WEIGHTS.text);
  const terms = topSharedTerms(a, b, 3);
  if (points < 2 || terms.length === 0) return [];
  return [{
    kind: "text",
    label: `Shared: ${terms.join(", ")}`,
    detail: `Your resume and ${company.name}'s work both mention ${terms.join(", ")}.`,
    points,
  }];
}

export function scoreCandidate(
  profile: ProfileFacts,
  company: MatchCompany,
  person: MatchPerson | undefined,
  ctx: ScoringContext,
): MatchResult {
  const reasons = [
    ...(person ? schoolReasons(profile, person) : []),
    ...(person ? companyReasons(profile, person, company) : []),
    ...domainWorkReason(profile, company),
    ...roleFitReason(profile, company),
    ...hiringReason(profile, company),
    ...preferenceReasons(profile, company),
    ...textReason(ctx, company, person),
  ].sort((a, b) => b.points - a.points);

  const score = Math.min(100, reasons.reduce((s, r) => s + r.points, 0));
  return { companyId: company.id, personId: person?.id ?? null, score, reasons };
}

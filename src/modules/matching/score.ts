import type { ProfileFacts } from "@/types/profile";
import { ROLE_FAMILIES, SECTOR_KEYWORDS, matchInstitution, normalizeOrg } from "@/lib/vocab";
import { buildIdf, cosine, tokenize, topSharedTerms, vectorize, type Idf } from "./tfidf";
import { matchOpenRoles } from "@/modules/hiring";
import { likelyRoles } from "./roles";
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
  timing: 5,
  sector: 4,
  stage: 2,
  city: 2,
  text: 5,
} as const;

/**
 * Sector words that are too common to prove anything on their own ("delivery",
 * "stock", "brand"). One of these needs a second hit before it counts as
 * domain work; specific words like "upi" or "dark store" count alone.
 */
const WEAK_KEYWORDS = new Set([
  "delivery", "credit", "bank", "trading", "stock", "claims", "health", "patient", "medical", "water", "energy", "weather",
  "manufacturing", "route", "fleet", "warehouse", "ev", "mobility", "brand", "consumer", "catalog", "retention", "gaming",
  "automation", "saas", "agents", "hardware", "edtech",
]);

/** Words a shared-terms chip may show: skills and domain terms, not resume filler like "question" or "intern". */
const GENERIC_TERMS = new Set(
  ("research question turn intern internship learning pro project projects team work worked working analytic analysis analyst " +
    "engineer engineering developer development student university college india indian company startup product products " +
    "platform solution solutions service services business user users customer customers data tool tools system systems " +
    "digital online help helping make making based end time year month day high low large small real world top best key good")
    .split(" "),
);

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

/** What the company does and the founder has done; research notes about the company are left out. */
export function companyDocument(c: MatchCompany, person?: MatchPerson): string {
  return [
    c.product,
    c.milestones.join(" "),
    person ? [person.role, ...person.priorCompanies, ...person.notable].join(" ") : "",
  ].join(" ");
}

export type ScoringContext = { idf: Idf; profileText: string; skillTerms: Set<string>; now: number };

export function buildContext(profile: ProfileFacts, companies: MatchCompany[], now = Date.now()): ScoringContext {
  const profileText = profileDocument(profile);
  const docs = [tokenize(profileText), ...companies.map((c) => tokenize(companyDocument(c)))];
  const skillTerms = new Set(tokenize([profile.skills.join(" "), ...profile.projects.map((p) => p.name)].join(" ")));
  return { idf: buildIdf(docs), profileText, skillTerms, now };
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
  const hits: { kw: string; work: string }[] = [];
  for (const w of work) {
    const lower = w.text.toLowerCase();
    for (const k of keywords) {
      if (hits.some((h) => h.kw === k)) continue;
      if (new RegExp(`(^|[^a-z])${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`).test(lower)) hits.push({ kw: k, work: w.name });
    }
  }
  // One specific keyword is enough; common words need a second, different hit.
  const strong = hits.find((h) => !WEAK_KEYWORDS.has(h.kw));
  if (!strong && hits.length < 2) return [];
  const lead = strong ?? hits[0];
  const words = [lead.kw, ...hits.filter((h) => h !== lead).map((h) => h.kw)].slice(0, 3);
  return [{
    kind: "domain_work",
    label: `Built in ${company.sector}`,
    detail: `Your "${lead.work}" involves ${words.join(", ")}, which is ${company.name}'s space (${company.sector}).`,
    points: WEIGHTS.domainWork,
  }];
}

const GENERIC_ROLE_WORDS = new Set(["engineer", "analyst", "product", "design", "developer", "api"]);

/** Whether a role you want is one this company is likely to need, from its hiring, product and sector. */
function roleFitReason(profile: ProfileFacts, company: MatchCompany): MatchReason[] {
  const { roles, fromHiring, fromProduct } = likelyRoles(company);
  for (const wanted of profile.targetRoles) {
    const w = wanted.toLowerCase();
    const exact = roles.find((r) => r.toLowerCase() === w);
    // "Engineer" or "analyst" alone says nothing; a near match needs a specific word in common.
    const specific = (terms: string[]) => terms.filter((t) => !GENERIC_ROLE_WORDS.has(t));
    const near =
      exact ??
      roles.find(
        (r) =>
          specific(ROLE_FAMILIES[wanted] ?? []).some((t) => r.toLowerCase().includes(t)) ||
          specific(ROLE_FAMILIES[r] ?? []).some((t) => w.includes(t)),
      );
    if (!near) continue;
    // Hiring and product evidence are firmer than a sector-wide guess, so they weigh more.
    const firm = fromHiring.has(near) || fromProduct.has(near);
    const why = fromHiring.has(near) ? "it is hiring for that kind of role" : fromProduct.has(near) ? "it fits what they build" : `${company.sector} teams commonly hire one`;
    const full = firm ? WEIGHTS.roleFit : Math.round(WEIGHTS.roleFit * 0.65);
    return [{
      kind: "role_fit",
      label: near,
      detail: `You want a ${wanted} role, and ${company.name} is likely to need a ${near}: ${why}.`,
      points: exact ? full : Math.round(full * 0.6),
    }];
  }
  return [];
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

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Months since a "Nov 2026"-style date, or null when it can't be read. */
export function monthsSince(roundDate: string | null | undefined, now: number): number | null {
  const m = roundDate?.trim().toLowerCase().match(/^([a-z]{3})[a-z]*\s+(\d{4})$/);
  if (!m || !MONTHS.includes(m[1])) return null;
  const d = new Date(now);
  return (d.getUTCFullYear() - Number(m[2])) * 12 + d.getUTCMonth() - MONTHS.indexOf(m[1]);
}

/** A round in the last few months: the team has fresh money and is most likely to be hiring. */
function timingReason(ctx: ScoringContext, company: MatchCompany): MatchReason[] {
  const months = monthsSince(company.roundDate, ctx.now);
  if (months === null || months < 0 || months > 4) return [];
  return [{
    kind: "timing",
    label: `Raised ${company.roundDate}`,
    detail: `${company.name} raised in ${company.roundDate}. Teams tend to hire in the months after a round.`,
    points: months <= 2 ? WEIGHTS.timing : Math.round(WEIGHTS.timing * 0.6),
  }];
}

function textReason(ctx: ScoringContext, company: MatchCompany, person?: MatchPerson): MatchReason[] {
  const a = vectorize(tokenize(ctx.profileText), ctx.idf);
  const b = vectorize(tokenize(companyDocument(company, person)), ctx.idf);
  const sim = cosine(a, b);
  const points = Math.round(Math.min(1, sim / TEXT_FULL_AT) * WEIGHTS.text);
  // Only score what can be shown: shared skills or domain words, never filler.
  const terms = topSharedTerms(a, b, 8)
    .filter((t) => !GENERIC_TERMS.has(t) && (ctx.skillTerms.has(t) || t.length >= 4))
    .slice(0, 3);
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
    ...timingReason(ctx, company),
    ...textReason(ctx, company, person),
  ].sort((a, b) => b.points - a.points);

  const score = Math.min(100, reasons.reduce((s, r) => s + r.points, 0));
  return { companyId: company.id, personId: person?.id ?? null, score, reasons };
}

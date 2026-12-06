import type { ProfileFacts } from "@/types/profile";
import type { FactUsed } from "@/types/outreach";
import type { MatchReason } from "@/modules/matching";
import { WEIGHTS } from "@/modules/matching/score";

const HIRING_EXACT_POINTS = WEIGHTS.hiring;

export type EmailCompany = {
  name: string;
  product: string;
  raise: string;
  roundDate: string;
  stageRaw: string;
  bestFitRole: string;
  teardownIdea: string;
  milestones: string[];
  sources: string[];
};

export type EmailPerson = {
  name: string;
  role: string;
  sources: string[];
};

export type EmailContext = {
  profile: ProfileFacts;
  company: EmailCompany;
  person: EmailPerson;
  reasons: MatchReason[];
};

/** Picks the user's project most related to this match, by the reason that named it. */
export function relevantProject(ctx: EmailContext) {
  const domain = ctx.reasons.find((r) => r.kind === "domain_work");
  const named = domain && ctx.profile.projects.find((p) => domain.detail.includes(p.name));
  return named ?? ctx.profile.projects[0];
}

/**
 * The open role an email may name: only an exact match against a role the
 * company actually lists. A near match ("analyst" in "Business Analyst") is
 * good for ranking but not something to claim in an email.
 */
export function verifiedOpening(reasons: EmailContext["reasons"]): string | null {
  const hiring = reasons.find((r) => r.kind === "hiring" && r.points >= HIRING_EXACT_POINTS);
  return hiring ? hiring.label.replace(/^Hiring: /, "") : null;
}

export function firstName(full: string): string {
  return full.split(/\s+/)[0] ?? full;
}

/**
 * The only facts a draft may use. Each one names its side and, where it came
 * from the database, its source URL, so the sidebar can show exactly what the
 * email relies on.
 */
export function collectFacts(ctx: EmailContext): FactUsed[] {
  const { profile, company, person, reasons } = ctx;
  const facts: FactUsed[] = [];
  const school = profile.education[0];
  if (school) {
    facts.push({
      key: "you.school",
      side: "you",
      text: [school.degree, school.field].filter(Boolean).join(", ") + ` at ${school.institution}${school.years ? ` (${school.years})` : ""}`,
    });
  }
  const project = relevantProject(ctx);
  if (project) facts.push({ key: "you.project", side: "you", text: `${project.name}: ${project.summary ?? ""}`.trim() });
  const job = profile.experience[0];
  if (job) facts.push({ key: "you.experience", side: "you", text: `${job.role ?? "Worked"} at ${job.company}` });
  if (profile.targetRoles[0]) facts.push({ key: "you.target", side: "you", text: `Looking for: ${profile.targetRoles[0]}` });

  for (const r of reasons.filter((r) => r.kind === "school" || r.kind === "company")) {
    facts.push({ key: `them.${r.kind}`, side: "them", text: r.detail, source: person.sources[0] });
  }
  const hiring = reasons.find((r) => r.kind === "hiring" && r.points >= HIRING_EXACT_POINTS);
  if (hiring) facts.push({ key: "company.hiring", side: "company", text: hiring.detail, source: hiring.source });
  facts.push({ key: "them.role", side: "them", text: `${person.name}, ${person.role} at ${company.name}`, source: person.sources[0] });
  if (company.milestones[0]) {
    facts.push({ key: "company.milestone", side: "company", text: company.milestones[0], source: company.sources[1] ?? company.sources[0] });
  }
  facts.push({ key: "company.product", side: "company", text: `${company.name}: ${company.product}`, source: company.sources[0] });
  return facts;
}

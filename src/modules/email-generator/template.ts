import type { DraftKind, Tone } from "@/types/outreach";
import { collectFacts, firstName, relevantProject, verifiedOpening, type EmailContext } from "./facts";
import type { Draft } from "./types";

export const MAX_WORDS = 130;

/** Lower-cases a sentence start, but not names like "Play Store" or acronyms like "UPI". */
function lowerFirst(s: string): string {
  if (!s) return s;
  const [first = "", second = ""] = s.split(/\s+/);
  const isAcronym = /^[A-Z0-9]{2,}\b/.test(first);
  // "Play Store …", "Rs 67 Cr …": a capital or a number next means the first word is a name or a unit.
  const isMultiWordName = /^[A-Z0-9$₹]/.test(second);
  if (isAcronym || isMultiWordName) return s;
  return s[0].toLowerCase() + s.slice(1);
}

function sentence(s: string): string {
  const t = s.trim().replace(/\s+/g, " ");
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

/** Resume bullets drop the subject ("Built a pipeline…"); put "I" back for an email. */
function projectSummary(summary: string | undefined): string {
  if (!summary) return "";
  const t = summary.trim();
  const pastTense = /^([A-Z][a-z]+ed|Built|Made|Wrote|Ran|Led|Set|Won|Taught|Drew)\b/;
  return sentence(pastTense.test(t) ? `I ${t[0].toLowerCase()}${t.slice(1)}` : t);
}

function shortProject(name: string): string {
  return name.split(/[:,]/)[0].trim();
}

function opener(ctx: EmailContext): string {
  const { profile, reasons } = ctx;
  const school = profile.education[0];
  const top = reasons[0];
  const project = relevantProject(ctx);
  const degree = school ? `${school.degree ?? "student"}${school.field ? ` (${school.field})` : ""}` : "";

  if (top?.kind === "school" && school) {
    return `We share ${top.label}: I'm in the ${degree} programme there now.`;
  }
  if (top?.kind === "company") {
    const job = profile.experience.find((e) => top.label.includes(e.company));
    return `We overlap at ${job?.company ?? top.label.replace("Both at ", "")}: I was ${job?.role ? `a ${job.role}` : "there"} too.`;
  }
  if (project) {
    const intro = `I'm ${profile.name ? firstName(profile.name) + ", " : ""}${school ? `a ${degree} student at ${school.institution}` : "a student"}.`;
    return `${intro} One recent project: ${shortProject(project.name)}. ${projectSummary(project.summary)}`.trim();
  }
  return `I'm ${profile.name || "a student"}${school ? `, studying ${degree} at ${school.institution}` : ""}.`;
}

function whyCompany(ctx: EmailContext): string {
  const { company } = ctx;
  // Only recent milestones read as news; an old incubation date does not.
  const year = String(new Date().getFullYear());
  const milestone = company.milestones.find((m) => m.includes(year) || m.includes(String(Number(year) - 1)));
  if (milestone) return sentence(`Saw the news at ${company.name}: ${lowerFirst(milestone)}`);
  return sentence(`${company.name}'s work on ${lowerFirst(company.product)} is close to what I like building`);
}

/**
 * Offers only work the profile actually contains: the most relevant project.
 * With no project there is nothing to offer, and the email says nothing.
 */
function offer(ctx: EmailContext): string {
  const project = relevantProject(ctx);
  if (!project) return "";
  return sentence(`Happy to walk you through my ${shortProject(project.name)} work if it's useful`);
}

function ask(tone: Tone, ctx: EmailContext): string {
  const opening = verifiedOpening(ctx.reasons);
  if (opening) {
    // A real opening beats a generic internship ask: name it, then ask about it.
    switch (tone) {
      case "direct":
        return `I saw the ${opening} opening on your careers page. Would you be open to a 15-minute call about it?`;
      case "curious":
        return `I saw the ${opening} opening. Could I ask you two questions about what that person would own, over a 15-minute call?`;
      case "builder":
        return `I also saw the ${opening} opening and would love to be considered.`;
    }
  }
  // No verified opening: a general note that doesn't claim one exists.
  const role = ctx.profile.targetRoles[0] || ctx.company.bestFitRole;
  switch (tone) {
    case "direct":
      return `Would you be open to a 15-minute call about how I could help as a ${role}?`;
    case "curious":
      return `Could I ask you two questions about how the team works, over a 15-minute call?`;
    case "builder":
      return `If it's useful, I'd love to talk about contributing as a ${role}.`;
  }
}

function subjectLine(ctx: EmailContext): string {
  const { reasons, company, profile } = ctx;
  const top = reasons[0];
  const opening = verifiedOpening(reasons);
  if (opening) return `${opening} at ${company.name}`;
  if (top?.kind === "school") return `${top.label}, and ${company.name}`;
  if (top?.kind === "company") return `${top.label}: a note about ${company.name}`;
  return `A note about ${company.name}`;
}

function signature(ctx: EmailContext): string {
  const { profile } = ctx;
  const school = profile.education[0];
  return [profile.name || "", school ? `${school.institution}` : ""].filter(Boolean).join("\n");
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Greeting and sign-off take about 15 words, so the core gets the rest. */
const CORE_LIMIT = MAX_WORDS - 15;

function outreachBody(tone: Tone, ctx: EmailContext): string {
  const parts = { opener: opener(ctx), why: whyCompany(ctx), offer: offer(ctx), ask: ask(tone, ctx) };
  const join = () => [parts.opener, parts.why, parts.offer, parts.ask].filter(Boolean).join(" ");
  // Cut the company sentence first, then the offer, until it fits.
  if (wordCount(join()) > CORE_LIMIT) parts.why = "";
  if (wordCount(join()) > CORE_LIMIT) parts.offer = "";
  return join();
}

export function renderTemplate(ctx: EmailContext, tone: Tone, kind: DraftKind): Draft {
  const name = firstName(ctx.person.name);
  const role = ctx.profile.targetRoles[0] || ctx.company.bestFitRole;
  let subject: string;
  let core: string;

  if (kind === "follow_up") {
    subject = `Re: ${subjectLine(ctx)}`;
    core = `Following up on my note about joining ${ctx.company.name} as a ${role}. ${offer(ctx) || "I'm still keen to help."} A short reply either way would help me plan.`;
  } else if (kind === "thank_you") {
    subject = `Thank you, ${name}`;
    core = `Thank you for the time and the candid answers about ${ctx.company.name}. I'll follow up on what we discussed this week.`;
  } else {
    subject = subjectLine(ctx);
    core = outreachBody(tone, ctx);
  }

  const body = `Hi ${name},\n\n${core}\n\nThanks,\n${signature(ctx)}`;
  return { subject, body, factsUsed: collectFacts(ctx), provider: "template", wordCount: wordCount(core) };
}

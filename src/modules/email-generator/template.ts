import type { DraftKind, Tone } from "@/types/outreach";
import { collectFacts, firstName, relevantProject, type EmailContext } from "./facts";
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

/**
 * The target-list notes are written to me ("you") about the company ("their").
 * In an email to the founder that flips: "you" becomes I/my, "their" becomes
 * your. Placeholders stop the two swaps from colliding.
 */
export function toFounderVoice(s: string): string {
  return s
    .replace(/\byou are\b/gi, "\u0001 am")
    .replace(/\byour\b/gi, "\u0002")
    .replace(/\byou\b/gi, "\u0001")
    .replace(/\btheir\b/gi, "your")
    .replace(/\bthey are\b/gi, "you are")
    .replace(/\b(they|them)\b/gi, "you")
    .replace(/\u0001/g, "I")
    .replace(/\u0002/g, "my");
}

/** Notes often end with advice to me ("…; check for an intern programme"). Keep the first clause. */
function firstClause(s: string): string {
  return s.split(/;\s|\.\s/)[0].trim();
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

const IMPERATIVE = /^(back-test|benchmark|run|map|walk|break|mystery-shop|measure|compare|classify|score|track|build|audit|time|test|place|collect|review)\b/i;

/**
 * Turns the teardown note from the target list into an offer. The notes come
 * in three shapes: "Label: details", an instruction ("Back-test their…"), or a
 * noun phrase. "Cold note only" means there is nothing to offer yet.
 */
export function offerSentence(idea: string): string {
  const text = toFounderVoice(idea.trim()).replace(/\.$/, "");
  if (!text || /^cold note only/i.test(text)) return "";
  const coldWith = text.match(/^cold note (?:with|including|plus)\s+(.+)$/i);
  if (coldWith) return sentence(`Before asking for anything, I'd like to send you ${firstClause(coldWith[1])}`);
  const labelled = text.match(/^([A-Za-z][\w\s/&-]{2,40}):\s*(.+)$/);
  if (labelled && !/\b(your|my)\b/i.test(labelled[1])) {
    return sentence(`Before asking for anything, I'd like to send you a short ${lowerFirst(labelled[1])}: ${lowerFirst(firstClause(labelled[2]))}`);
  }
  const core = firstClause(text);
  if (IMPERATIVE.test(core)) return sentence(`Before asking for anything, I'd like to ${lowerFirst(core)} and send you what I find`);
  return sentence(`Before asking for anything, I'd like to send you a short piece of work: ${lowerFirst(core)}`);
}

function offer(ctx: EmailContext): string {
  return offerSentence(ctx.company.teardownIdea);
}

function ask(tone: Tone, ctx: EmailContext): string {
  const hiring = ctx.reasons.find((r) => r.kind === "hiring");
  const opening = hiring?.label.replace(/^Hiring: /, "");
  if (opening) {
    // A real opening beats a generic internship ask: name it, then ask about it.
    switch (tone) {
      case "direct":
        return `I saw the ${opening} opening on your careers page. Would you be open to a 15-minute call about it?`;
      case "curious":
        return `I saw the ${opening} opening. Could I ask you two questions about what that person would own, over a 15-minute call?`;
      case "builder":
        return `Happy to send the work first; I also saw the ${opening} opening and would love to be considered.`;
    }
  }
  const role = ctx.profile.targetRoles[0] || ctx.company.bestFitRole;
  switch (tone) {
    case "direct":
      return `Would you be open to a 15-minute call about a ${role} internship?`;
    case "curious":
      return `Could I ask you two questions about how the team works, over a 15-minute call?`;
    case "builder":
      return `Happy to send the work first; if it's useful, I'd love to talk about a ${role} internship.`;
  }
}

function subjectLine(ctx: EmailContext): string {
  const { reasons, company, profile } = ctx;
  const top = reasons[0];
  const role = profile.targetRoles[0] || company.bestFitRole;
  if (top?.kind === "school") return `${top.label} student, ${role} at ${company.name}?`;
  if (top?.kind === "company") return `${top.label}: ${role} at ${company.name}`;
  return `${role} internship at ${company.name}`;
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
    core = `Following up on my note about a ${role} internship at ${ctx.company.name}. ${offer(ctx) || "I'm still keen to help."} A short reply either way would help me plan.`;
  } else if (kind === "thank_you") {
    subject = `Thank you, ${name}`;
    core = `Thank you for the time and the candid answers about ${ctx.company.name}. I'll send over what we discussed this week. ${offer(ctx)}`.trim();
  } else {
    subject = subjectLine(ctx);
    core = outreachBody(tone, ctx);
  }

  const body = `Hi ${name},\n\n${core}\n\nThanks,\n${signature(ctx)}`;
  return { subject, body, factsUsed: collectFacts(ctx), provider: "template", wordCount: wordCount(core) };
}

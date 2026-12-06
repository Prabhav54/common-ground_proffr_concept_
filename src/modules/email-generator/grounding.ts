import type { ProfileFacts } from "@/types/profile";

/**
 * Grounding check: every proper noun and number in a draft must appear in the
 * facts the draft was allowed to use. Anything else is treated as a possible
 * hallucination and the draft is rejected.
 */

const ALLOWED_WORDS = new Set(
  ("hi hello hey dear thanks thank best regards cheers would could can i i'm i'd i've i'll we we're you your " +
    "if happy before after saw following quick short recently also either a an the my our is it this that " +
    "monday tuesday wednesday thursday friday next week internship intern call re fyi ps " +
    // Words the template itself starts sentences with.
    "one recent project share overlap news thanks looking")
    .split(" "),
);

function tokens(text: string): string[] {
  return text.match(/[A-Za-z][A-Za-z0-9.&'+-]*[A-Za-z0-9]|[A-Za-z]|\d[\d,.]*%?/g) ?? [];
}

export function unsupportedTerms(draft: string, allowedCorpus: string): string[] {
  const allowed = new Set(tokens(allowedCorpus.toLowerCase()).map((t) => t.replace(/[.,]$/, "")));
  const flagged = new Set<string>();
  for (const raw of tokens(draft)) {
    const t = raw.replace(/[.,]$/, "");
    const lower = t.toLowerCase();
    const isNumber = /\d/.test(t);
    const isProper = /^[A-Z]/.test(t) || /[A-Z].*[A-Z]/.test(t);
    if (!isNumber && !isProper) continue;
    if (ALLOWED_WORDS.has(lower)) continue;
    if (allowed.has(lower)) continue;
    if (isNumber && t === "15") continue; // the standard "15-minute call" ask
    flagged.add(t);
  }
  return [...flagged];
}

/** First-person claims of work done, and offers to send or show work. */
const CLAIM = /\bI(?:'ve| have)?\s+(?:built|created|made|wrote|designed|led|shipped|developed|ran|published|prepared|put together|analy[sz]ed|launched)\b/i;
const OFFER = /\b(?:send|share|show|walk you through)\b.*\b(?:teardown|audit|analysis|report|deck|prototype|project|model|dashboard|work|study|benchmark|review)\b/i;
const FILLER = new Set(
  ("about with that this from your their into over what which when where would could should happy like send share show walk through work " +
    "short piece before asking anything useful have built made wrote created designed some small quick").split(" "),
);

/**
 * Sentences that claim or offer work the profile doesn't contain. A claim is
 * backed when most of its content words appear somewhere in the profile.
 */
export function unbackedOffers(draft: string, profileCorpus: string): string[] {
  const stem = (w: string) => w.replace(/s$/, "");
  const known = new Set((profileCorpus.toLowerCase().match(/[a-z][a-z0-9-]{3,}/g) ?? []).map(stem));
  const out: string[] = [];
  for (const sentence of draft.split(/(?<=[.!?])\s+|\n+/)) {
    if (!CLAIM.test(sentence) && !OFFER.test(sentence)) continue;
    const words = (sentence.toLowerCase().match(/[a-z][a-z0-9-]{3,}/g) ?? []).filter((w) => !FILLER.has(w)).map(stem);
    if (words.length === 0) continue;
    const backed = words.filter((w) => known.has(w)).length;
    if (backed / words.length < 0.5) out.push(sentence.trim());
  }
  return out;
}

/** Everything the user's own profile says, for checking what an email claims about them. */
export function profileText(p: ProfileFacts): string {
  return [
    p.name,
    p.headline,
    ...p.education.map((e) => `${e.institution} ${e.degree ?? ""} ${e.field ?? ""}`),
    ...p.experience.map((e) => `${e.company} ${e.role ?? ""}`),
    ...p.projects.map((x) => `${x.name} ${x.summary ?? ""}`),
    ...p.skills,
    ...p.targetRoles,
  ].join(" ");
}

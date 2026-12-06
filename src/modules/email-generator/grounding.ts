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

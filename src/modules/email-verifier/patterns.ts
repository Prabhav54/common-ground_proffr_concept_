/**
 * Address patterns, ordered by how often they show up at small Indian
 * startups. The priors are my working assumption from looking at public
 * founder addresses, not a measured dataset; the methodology doc says so.
 */
export type PatternId =
  | "first"
  | "first.last"
  | "firstlast"
  | "flast"
  | "f.last"
  | "firstl"
  | "first_last"
  | "last";

export const PATTERN_PRIORS: Record<PatternId, number> = {
  first: 0.4,
  "first.last": 0.2,
  firstlast: 0.1,
  flast: 0.08,
  "f.last": 0.06,
  firstl: 0.06,
  first_last: 0.05,
  last: 0.05,
};

export type NameParts = { first: string; last: string };

export function splitName(full: string): NameParts {
  const parts = full
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .filter((p) => !["dr", "mr", "ms", "mrs"].includes(p));
  if (parts.length === 0) return { first: "", last: "" };
  return { first: parts[0], last: parts.length > 1 ? parts[parts.length - 1] : "" };
}

export function localPart(pattern: PatternId, { first, last }: NameParts): string | null {
  const f = first[0] ?? "";
  const l = last[0] ?? "";
  const hasLast = last.length > 1;
  switch (pattern) {
    case "first":
      return first || null;
    case "first.last":
      return hasLast ? `${first}.${last}` : null;
    case "firstlast":
      return hasLast ? `${first}${last}` : null;
    case "flast":
      return hasLast ? `${f}${last}` : null;
    case "f.last":
      return hasLast ? `${f}.${last}` : null;
    case "firstl":
      return l ? `${first}${l}` : null;
    case "first_last":
      return hasLast ? `${first}_${last}` : null;
    case "last":
      return hasLast ? last : null;
  }
}

export type Candidate = { address: string; pattern: PatternId; prior: number };

export function generateCandidates(fullName: string, domain: string): Candidate[] {
  const name = splitName(fullName);
  const seen = new Set<string>();
  const out: Candidate[] = [];
  for (const pattern of Object.keys(PATTERN_PRIORS) as PatternId[]) {
    const local = localPart(pattern, name);
    if (!local) continue;
    const address = `${local}@${domain.toLowerCase()}`;
    if (seen.has(address)) continue;
    seen.add(address);
    out.push({ address, pattern, prior: PATTERN_PRIORS[pattern] });
  }
  return out;
}

/**
 * Given one real address at the domain and the name it belongs to, work out
 * which pattern the company uses. This is the cheapest strong signal there is.
 */
export function inferPattern(email: string, fullName: string): PatternId | null {
  const local = email.split("@")[0]?.toLowerCase();
  if (!local) return null;
  const name = splitName(fullName);
  for (const pattern of Object.keys(PATTERN_PRIORS) as PatternId[]) {
    if (localPart(pattern, name) === local) return pattern;
  }
  return null;
}

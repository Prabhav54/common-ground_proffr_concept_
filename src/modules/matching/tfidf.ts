/**
 * Minimal TF-IDF with cosine similarity. No embeddings and no API calls, so
 * the same inputs always give the same score, and the shared terms can be shown
 * as the reason.
 */

const STOPWORDS = new Set(
  ("a an and are as at be by for from has have in into is it its of on or that the this to was were will with " +
    "your you their they them we our us i me my he she his her not but if than then so such can also about over " +
    "across per more most up out new now built build building using use used via within each other who what which " +
    "how all any one two three first after before both while where when there here these those very just like " +
    "around under between them it's that's github demo live certificate link")
    .split(" "),
);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#\- ]+/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^-+|-+$/g, ""))
    .filter((t) => t.length > 2 && !STOPWORDS.has(t) && !/^\d+$/.test(t))
    .map(stem);
}

/** Very light stemming: enough to fold "pipelines" into "pipeline". */
function stem(t: string): string {
  if (t.length > 5 && t.endsWith("ies")) return t.slice(0, -3) + "y";
  if (t.length > 4 && t.endsWith("s") && !t.endsWith("ss")) return t.slice(0, -1);
  return t;
}

export type Idf = Map<string, number>;
export type Vector = Map<string, number>;

export function buildIdf(docs: string[][]): Idf {
  const df = new Map<string, number>();
  for (const doc of docs) for (const term of new Set(doc)) df.set(term, (df.get(term) ?? 0) + 1);
  const n = docs.length;
  const idf: Idf = new Map();
  for (const [term, count] of df) idf.set(term, Math.log((1 + n) / (1 + count)) + 1);
  return idf;
}

export function vectorize(tokens: string[], idf: Idf): Vector {
  const tf = new Map<string, number>();
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
  const v: Vector = new Map();
  for (const [term, count] of tf) {
    const w = idf.get(term);
    if (w) v.set(term, (1 + Math.log(count)) * w);
  }
  return v;
}

export function cosine(a: Vector, b: Vector): number {
  let dot = 0;
  for (const [term, w] of a) {
    const other = b.get(term);
    if (other) dot += w * other;
  }
  const norm = (v: Vector) => Math.sqrt([...v.values()].reduce((s, w) => s + w * w, 0));
  const denom = norm(a) * norm(b);
  return denom === 0 ? 0 : dot / denom;
}

/** Terms that contribute most to the similarity, for display. */
export function topSharedTerms(a: Vector, b: Vector, limit = 4): string[] {
  return [...a.entries()]
    .filter(([term]) => b.has(term))
    .map(([term, w]) => [term, w * (b.get(term) ?? 0)] as const)
    .sort((x, y) => y[1] - x[1])
    .slice(0, limit)
    .map(([term]) => term);
}

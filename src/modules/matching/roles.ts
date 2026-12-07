import { ROLE_FAMILIES } from "@/lib/vocab";

type RoleSource = { name: string; sector: string; product: string; openRoles?: { title: string }[] };

/** Roles startups in each sector commonly hire for early on. */
const SECTOR_ROLES: Record<string, string[]> = {
  "AI & SaaS": ["Software Engineer", "Full-Stack Engineer", "ML Engineer", "Product Manager", "Sales", "Growth"],
  "AI & Deep Tech": ["ML Engineer", "Software Engineer", "Backend Engineer", "Data Scientist", "DevOps"],
  "Fintech & Insurance": ["Backend Engineer", "Software Engineer", "Data Analyst", "Risk Analyst", "Product Manager", "Business Analyst"],
  Health: ["Software Engineer", "Product Manager", "Operations", "Data Analyst", "Business Analyst"],
  "Quick Commerce": ["Operations", "Data Analyst", "Product Analyst", "Software Engineer", "Growth", "Business Analyst"],
  "Consumer Brands": ["Growth", "Marketing", "Content", "Operations", "Business Analyst"],
  "Consumer Apps & Gaming": ["Mobile Engineer", "Frontend Engineer", "Product Manager", "Product Designer", "Growth", "Data Analyst"],
  "Logistics & Mobility": ["Operations", "Software Engineer", "Data Analyst", "Business Analyst", "Strategy"],
  "Climate & Industrial": ["Software Engineer", "Data Scientist", "Operations", "Business Analyst", "Strategy"],
};

/** Words in what a company builds that point to a role. */
const PRODUCT_ROLES: [RegExp, string[]][] = [
  [/\b(ai|llm|genai|generative|agents?|machine learning|ml|computer vision|voice ai)\b/i, ["ML Engineer", "Data Scientist"]],
  [/\b(data|analytics|insights|intelligence)\b/i, ["Data Engineer", "Data Analyst"]],
  [/\b(app|mobile)\b/i, ["Mobile Engineer"]],
  [/\b(b2b|saas|enterprise|platform for)\b/i, ["Sales"]],
  [/\b(lending|credit|loans?|insurance|nbfc|underwriting)\b/i, ["Risk Analyst"]],
  [/\b(d2c|brand|beauty|apparel|fashion|food|beverage|snacks?)\b/i, ["Growth", "Marketing"]],
];

export type LikelyRoles = { roles: string[]; fromHiring: Set<string>; fromProduct: Set<string> };

const GENERIC = new Set(["engineer", "analyst", "product", "design", "developer", "api"]);

/** Map a job title to the closest role option, e.g. "SDE II, Payments" to Software Engineer. */
function roleForTitle(title: string): string | undefined {
  const t = title.toLowerCase();
  let best: { role: string; len: number } | undefined;
  for (const [role, terms] of Object.entries(ROLE_FAMILIES)) {
    for (const term of terms) {
      // A specific word ("backend") beats a generic one ("engineer").
      const len = GENERIC.has(term) ? term.length - 100 : term.length;
      if (t.includes(term) && (!best || len > best.len)) best = { role, len };
    }
  }
  return best?.role;
}

/**
 * The roles a company most likely needs, from what it is hiring for, what it
 * builds and its sector, in that order of trust. Used instead of a single
 * hand-picked "best-fit role" so no one's own job search skews the ranking.
 */
export function likelyRoles(c: RoleSource): LikelyRoles {
  const fromHiring = new Set((c.openRoles ?? []).map((r) => roleForTitle(r.title)).filter((r): r is string => !!r));
  const fromProduct = new Set(PRODUCT_ROLES.filter(([re]) => re.test(c.product)).flatMap(([, roles]) => roles));
  const roles = [...new Set([...fromHiring, ...fromProduct, ...(SECTOR_ROLES[c.sector] ?? [])])];
  return { roles, fromHiring, fromProduct };
}

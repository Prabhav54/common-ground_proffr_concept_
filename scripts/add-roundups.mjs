/**
 * Expands scripts/data/nov-2026-roundups.mjs into the two inputs build-startups.ts reads:
 *   data/source/roundups-2026.json   company rows (same shape as the target lists)
 *   data/research/batch9.json        founders, one source URL per person
 * and scripts/data/pending-founders.mjs into data/research/batch10.json (founders for
 * companies that were already listed without any).
 * Hooks and teardown ideas are written per sector, from the product line only, so
 * they never claim anything the sources do not say.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROWS } from "./data/nov-2026-roundups.mjs";
import { PENDING } from "./data/pending-founders.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const ROLE_BY_SECTOR = {
  "AI Apps & B2B SaaS": "Product Analyst",
  "AI Infrastructure": "Data Engineer",
  "FinTech": "Risk Analyst",
  "Insurance": "Risk Analyst",
  "Health Tech": "Data Scientist",
  "Logistics": "Business Analyst",
  "eCommerce": "Business Analyst",
  "Consumer": "Business Analyst",
  "Quick Commerce": "Business Analyst",
  "Consumer Apps & Gaming": "Product Analyst",
  "Climate & Industrial": "Data Scientist",
};

const TEARDOWN_BY_SECTOR = {
  "AI Apps & B2B SaaS": "Sign up or watch the demo, map the onboarding funnel step by step, and list three places where users would drop off.",
  "AI Infrastructure": "Benchmark the public docs and pricing against two alternatives and write up where a team would choose them.",
  "FinTech": "Walk through the customer journey and the public pricing, and compare approval, fees and risk checks with two incumbents.",
  "Insurance": "Compare the product's pricing and claims promise with two incumbents using public data.",
  "Health Tech": "Map the patient or clinician journey and pull public outcome or adoption numbers to size the problem.",
  "Logistics": "Map one delivery flow end to end and estimate unit cost per drop from public numbers.",
  "eCommerce": "Audit the catalogue, pricing and reviews across their site and two marketplaces, and spot the gaps.",
  "Consumer": "Do a review and pricing audit across their channels and two competitors, and pull out the top three complaints.",
  "Quick Commerce": "Compare delivery promises and basket prices against two quick-commerce apps in one city.",
  "Consumer Apps & Gaming": "Play or use the app for a week, track the retention hooks, and compare them with two similar apps.",
  "Climate & Industrial": "Size the market from public data and compare the unit economics of their approach with the incumbent method.",
};

function stage(s) {
  return s;
}

const source = [];
const research = [];
for (const [id, name, sector, stageRaw, raise, date, investors, product, city, domain, dealSrc, founderSrc, founders] of ROWS) {
  source.push({
    id,
    name,
    sector,
    stage: stage(stageRaw),
    raise,
    date,
    investors,
    product,
    role: ROLE_BY_SECTOR[sector],
    hook: `${product}. A ${stageRaw.toLowerCase()} round in ${date} usually means the team is hiring and setting new targets, so ask which metric they need to move first.`,
    teardown: TEARDOWN_BY_SECTOR[sector],
    contact: `Founders (${founders.map((f) => f[0]).join(", ")})`,
    why: "",
    src: dealSrc,
    hq: city ?? "Not stated in sources",
    _list: "roundups-2026",
  });
  research.push({
    id,
    domain,
    domainVerified: Boolean(domain),
    ...(city ? { city } : {}),
    people: founders.map(([n, role, education, prior]) => ({
      name: n,
      role,
      education,
      prior,
      src: [founderSrc ?? dealSrc],
    })),
    notes: [`${raise} ${stageRaw} round (${date}); investors: ${investors}`],
    companySrc: founderSrc && founderSrc !== dealSrc ? [founderSrc] : [],
  });
}

const ids = new Set();
for (const r of source) {
  if (ids.has(r.id)) throw new Error(`duplicate id ${r.id}`);
  ids.add(r.id);
}
fs.writeFileSync(path.join(ROOT, "data/source/roundups-2026.json"), JSON.stringify(source, null, 2) + "\n");
fs.writeFileSync(path.join(ROOT, "data/research/batch9.json"), JSON.stringify(research, null, 2) + "\n");
console.log(`rows: ${source.length}, founders: ${research.reduce((n, r) => n + r.people.length, 0)}`);

const startups = JSON.parse(fs.readFileSync(path.join(ROOT, "data/startups.json"), "utf8")).companies;
const byId = new Map(startups.map((c) => [c.id, c]));
const batch10 = PENDING.map(([id, src, people]) => {
  const c = byId.get(id);
  if (!c) throw new Error(`unknown company ${id}`);
  return {
    id,
    domain: c.domain,
    domainVerified: c.domainVerified,
    ...(c.city ? { city: c.city } : {}),
    people: people.map(([n, role, education, prior]) => ({ name: n, role, education, prior, src: [src ?? c.sources[0]] })),
    notes: c.milestones,
    companySrc: src && !c.sources.includes(src) ? [src] : [],
  };
});
fs.writeFileSync(path.join(ROOT, "data/research/batch10.json"), JSON.stringify(batch10, null, 2) + "\n");
console.log(`pending filled: ${batch10.length}`);

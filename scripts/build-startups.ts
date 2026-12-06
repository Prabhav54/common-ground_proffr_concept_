/**
 * Builds data/startups.json from two hand-maintained inputs:
 *   data/source/target-lists.raw.json  companies from my three target lists
 *   data/source/dashboard-additions.json  companies only on my outreach dashboard
 *   data/source/roundups-2026.json     Oct–Nov 2026 funding roundups (scripts/add-roundups.mjs)
 *   data/research/*.json               founder research, one source URL per fact
 * The output is validated with Zod so a bad edit fails loudly here, not at seed time.
 */
import fs from "node:fs";
import path from "node:path";
import { companySeedSchema, startupsFileSchema, type CompanySeed } from "../src/types/startup";
import { cleanCompany, isListed } from "../src/modules/directory/clean";

type RawListItem = {
  id: string;
  name: string;
  sector: string;
  stage: string;
  raise: string;
  date: string;
  investors: string;
  product: string;
  role: string;
  hook: string;
  teardown: string;
  contact: string;
  top?: number;
  why?: string;
  src: string;
  hq: string;
  day?: number;
};

type ResearchPerson = {
  name: string;
  role: string;
  education: string[];
  prior: string[];
  notable?: string[];
  src: string[];
};

type ResearchEntry = {
  id: string;
  domain: string;
  domainVerified: boolean;
  city?: string;
  people: ResearchPerson[];
  notes: string[];
  companySrc: string[];
};

const ROOT = path.resolve(__dirname, "..");

const KNOWN_CITIES = [
  "Bengaluru", "Mumbai", "Gurugram", "Pune", "New Delhi", "Delhi NCR", "Delhi", "Noida",
  "Hyderabad", "Chennai", "Ahmedabad", "Kolkata", "Jaipur", "Chandigarh", "Dehradun",
];

function cityFrom(hq: string): string | null {
  if (hq.toLowerCase().startsWith("not stated")) return null;
  const hit = KNOWN_CITIES.find((c) => hq.includes(c));
  if (hit === "Delhi") return "New Delhi";
  return hit ?? null;
}

function slug(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function readResearch(): Map<string, ResearchEntry> {
  const dir = path.join(ROOT, "data/research");
  const map = new Map<string, ResearchEntry>();
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const entries = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")) as ResearchEntry[];
    for (const e of entries) map.set(e.id, e);
  }
  return map;
}

function build(): CompanySeed[] {
  // My three target lists first, then companies only on my outreach dashboard.
  const raw = ["target-lists.raw.json", "dashboard-additions.json", "roundups-2026.json"].flatMap(
    (f) => JSON.parse(fs.readFileSync(path.join(ROOT, "data/source", f), "utf8")) as RawListItem[],
  );
  const research = readResearch();
  // Official websites found later for companies whose research had none (see data/source/domains.json).
  const domains = JSON.parse(fs.readFileSync(path.join(ROOT, "data/source/domains.json"), "utf8")) as Record<string, string>;
  const seen = new Set<string>();
  const out: CompanySeed[] = [];

  for (const item of raw) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    const r = research.get(item.id);

    const people = (r?.people ?? []).map((p) => ({
      id: `${item.id}-${slug(p.name)}`,
      name: p.name,
      role: p.role,
      education: p.education,
      priorCompanies: p.prior,
      notable: p.notable ?? [],
      sources: p.src,
    }));

    const sources = [item.src, ...(r?.companySrc ?? [])].filter((u, i, a) => a.indexOf(u) === i);

    const row = {
        id: item.id,
        name: item.name,
        domain: r?.domain ?? domains[item.id] ?? null,
        domainVerified: r?.domain ? r.domainVerified : Boolean(domains[item.id]),
        sector: item.sector,
        stage: item.stage,
        stageRaw: item.stage,
        raise: item.raise,
        roundDate: item.date,
        investors: item.investors,
        product: item.product,
        city: r?.city ?? cityFrom(item.hq),
        hqNote: item.hq,
        bestFitRole: item.role,
        hook: item.hook,
        whyMe: item.why ?? "",
        teardownIdea: item.teardown,
        contactHint: item.contact,
        listDay: item.day ?? null,
        topPick: item.top ? item.top : null,
        milestones: r?.notes ?? [],
        sources,
        researchStatus: people.length > 0 ? "researched" : "pending",
        people,
    };
    // Only real startups with founders on file and a 2026 round make it into the product, normalised.
    if (isListed(row)) out.push(companySeedSchema.parse(cleanCompany(row)));
  }

  for (const id of research.keys()) {
    if (!seen.has(id)) throw new Error(`Research entry "${id}" has no matching company in the target lists`);
  }
  return out;
}

const companies = build();
const file = startupsFileSchema.parse({ generatedAt: new Date().toISOString(), companies });
fs.writeFileSync(path.join(ROOT, "data/startups.json"), JSON.stringify(file, null, 2) + "\n");

const researched = companies.filter((c) => c.researchStatus === "researched");
const people = researched.reduce((n, c) => n + c.people.length, 0);
console.log(`companies: ${companies.length}, researched: ${researched.length}, people: ${people}`);

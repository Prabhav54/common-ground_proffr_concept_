import { describe, expect, it } from "vitest";
import { profileFactsSchema } from "@/types/profile";
import { rankPeople, WEIGHTS } from "./index";
import { cosine, tokenize, vectorize, buildIdf } from "./tfidf";
import type { MatchCompany, MatchPerson } from "./types";

const profile = profileFactsSchema.parse({
  name: "Asha Verma",
  education: [{ institution: "IIT Guwahati", degree: "B.Tech", years: "2022 – 2026" }],
  experience: [{ company: "Flipkart", role: "Data Intern" }],
  projects: [{ name: "Quick-commerce review pipeline", summary: "Tagged reviews from 5 quick-commerce apps." }],
  skills: ["Python", "SQL", "ETL"],
  targetRoles: ["Data Engineer"],
  preferredSectors: ["Quick Commerce"],
  preferredCities: ["Bengaluru"],
});

const company = (over: Partial<MatchCompany>): MatchCompany => ({
  id: "c",
  name: "Co",
  sector: "Fintech & Insurance",
  stage: "Seed",
  city: null,
  product: "Lending platform",
  hook: "",
  teardownIdea: "",
  bestFitRole: "Risk Analyst",
  milestones: [],
  ...over,
});

const person = (over: Partial<MatchPerson>): MatchPerson => ({
  id: "p",
  companyId: "c",
  name: "Ravi Kumar",
  role: "Co-founder",
  education: [],
  priorCompanies: [],
  notable: [],
  ...over,
});

describe("rankPeople", () => {
  const companies = [
    company({ id: "qc", name: "QuickCo", sector: "Quick Commerce", city: "Bengaluru", bestFitRole: "Data Engineer", product: "10-minute grocery with ETL-heavy ops" }),
    company({ id: "fin", name: "LendCo" }),
  ];
  const people = [
    person({ id: "same-school", companyId: "fin", name: "Neha Rao", education: ["IIT Guwahati"] }),
    person({ id: "same-company", companyId: "fin", name: "Karan Shah", priorCompanies: ["Flipkart (VP)"] }),
    person({ id: "nothing", companyId: "fin", name: "Zoe Fernandes" }),
    person({ id: "sector-fit", companyId: "qc", name: "Arjun Iyer" }),
  ];
  const ranked = rankPeople(profile, companies, people);
  const byId: Record<string, (typeof ranked)[number]> = Object.fromEntries(ranked.map((r) => [r.personId ?? r.companyId, r]));

  it("gives a shared school its full weight with evidence naming both sides", () => {
    const school = byId["same-school"].reasons.find((r) => r.kind === "school");
    expect(school?.points).toBe(WEIGHTS.school);
    expect(school?.detail).toContain("IIT Guwahati");
    expect(school?.detail).toContain("Neha");
  });

  it("matches a prior employer after normalising names", () => {
    expect(byId["same-company"].reasons.some((r) => r.kind === "company")).toBe(true);
  });

  it("never invents a reason when nothing overlaps", () => {
    expect(byId["nothing"].score).toBe(0);
    expect(byId["nothing"].reasons).toEqual([]);
  });

  it("ranks real overlaps above no overlap", () => {
    const order = ranked.map((r) => r.personId);
    expect(order.indexOf("same-school")).toBeLessThan(order.indexOf("nothing"));
    expect(order.indexOf("sector-fit")).toBeLessThan(order.indexOf("nothing"));
  });

  it("is deterministic", () => {
    expect(rankPeople(profile, companies, people)).toEqual(ranked);
  });

  it("keeps scores within 0-100", () => {
    for (const r of ranked) {
      expect(r.score).toBeGreaterThanOrEqual(0);
      expect(r.score).toBeLessThanOrEqual(100);
    }
  });
});

describe("tfidf", () => {
  it("scores identical documents at 1 and disjoint ones at 0", () => {
    const a = tokenize("data pipelines for quick commerce");
    const b = tokenize("satellite imaging hardware");
    const idf = buildIdf([a, b]);
    expect(cosine(vectorize(a, idf), vectorize(a, idf))).toBeCloseTo(1);
    expect(cosine(vectorize(a, idf), vectorize(b, idf))).toBe(0);
  });

  it("folds simple plurals", () => {
    expect(tokenize("pipelines")).toEqual(tokenize("pipeline"));
  });
});

describe("generic institutions", () => {
  it("treats a bare 'IIT' as the same network, never the same school", async () => {
    const { scoreCandidate, buildContext } = await import("./index");
    const { profileFactsSchema } = await import("@/types/profile");
    const me = profileFactsSchema.parse({ education: [{ institution: "IIT BHU", degree: "B.Tech" }] });
    const company = { id: "c", name: "C", sector: "Consumer Brands", stage: "Seed", city: null, product: "", hook: "", teardownIdea: "", bestFitRole: "", milestones: [] };
    const founder = { id: "p", companyId: "c", name: "Asha Rao", role: "Founder", education: ["IIT"], priorCompanies: [], notable: [] };
    const r = scoreCandidate(me, company, founder, buildContext(me, [company]));
    expect(r.reasons.some((x) => x.kind === "school")).toBe(false);
    expect(r.reasons.find((x) => x.kind === "school_network")?.detail).toContain("IIT BHU");
  });
});

describe("hiring signal", () => {
  it("matches an open role to the role you want, and links the posting", async () => {
    const { matchOpenRoles } = await import("@/modules/hiring");
    const roles = [
      { title: "Security Engineer", url: "https://x.test/1", location: null, team: null },
      { title: "AI Product Analyst Intern", url: "https://x.test/2", location: null, team: null },
    ];
    expect(matchOpenRoles(roles, ["Product Analyst"])?.role.url).toBe("https://x.test/2");
    expect(matchOpenRoles(roles, ["Data Scientist"])).toBeNull();
  });
});

describe("ranking reliability", () => {
  it("does not count one common word as domain work", async () => {
    const { scoreCandidate, buildContext } = await import("./index");
    const me = profileFactsSchema.parse({ name: "A", projects: [{ name: "Rapid Prototypes", summary: "Built 4 apps, one tracks stock prices." }] });
    const fin = company({ id: "f", name: "FinCo", sector: "Fintech & Insurance" });
    const r = scoreCandidate(me, fin, person({}), buildContext(me, [fin]));
    expect(r.reasons.some((x) => x.kind === "domain_work")).toBe(false);
  });

  it("counts a specific word on its own", async () => {
    const { scoreCandidate, buildContext } = await import("./index");
    const me = profileFactsSchema.parse({ name: "A", projects: [{ name: "UPI fraud model", summary: "Flagged risky UPI payments." }] });
    const fin = company({ id: "f", name: "FinCo", sector: "Fintech & Insurance" });
    const r = scoreCandidate(me, fin, person({}), buildContext(me, [fin]));
    expect(r.reasons.find((x) => x.kind === "domain_work")?.detail).toContain("upi");
  });

  it("boosts a recent round and ignores an old one", async () => {
    const { scoreCandidate, buildContext } = await import("./index");
    const now = Date.UTC(2026, 11, 7);
    const recent = company({ id: "r", roundDate: "Nov 2026" });
    const old = company({ id: "o", roundDate: "Apr 2026" });
    const ctx = buildContext(profile, [recent, old], now);
    expect(scoreCandidate(profile, recent, person({}), ctx).reasons.some((x) => x.kind === "timing")).toBe(true);
    expect(scoreCandidate(profile, old, person({}), ctx).reasons.some((x) => x.kind === "timing")).toBe(false);
  });

  it("spreads the top of the list across companies and puts the CTO first for technical roles", () => {
    const cos = [company({ id: "a", name: "A", sector: "Quick Commerce" }), company({ id: "b", name: "B", sector: "Quick Commerce" })];
    const ppl = [
      person({ id: "a-ceo", companyId: "a", role: "Co-founder & CEO" }),
      person({ id: "a-cto", companyId: "a", role: "Co-founder & CTO" }),
      person({ id: "b-ceo", companyId: "b", role: "Founder & CEO" }),
    ];
    const order = rankPeople(profile, cos, ppl).map((r) => r.personId);
    expect(order.indexOf("a-cto")).toBeLessThan(order.indexOf("a-ceo"));
    expect(order.slice(0, 2)).toContain("b-ceo");
  });
});

describe("likely roles", () => {
  it("ignores the hand-picked best-fit role and reads hiring, product and sector", async () => {
    const { likelyRoles } = await import("./index");
    const snacks = company({ sector: "Consumer Brands", product: "D2C snacks brand", bestFitRole: "Data Engineer" });
    expect(likelyRoles(snacks).roles).not.toContain("Data Engineer");
    expect(likelyRoles(snacks).roles).toContain("Growth");
    const hiring = company({ sector: "Health", product: "Clinic software", openRoles: [{ title: "Senior Backend Engineer", url: "x" }] });
    expect(likelyRoles(hiring).roles[0]).toBe("Backend Engineer");
  });
});

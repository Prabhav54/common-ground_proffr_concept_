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
  sector: "FinTech",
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

import { describe, expect, it } from "vitest";
import { profileFactsSchema } from "@/types/profile";
import type { EmailContext } from "./facts";
import { offerSentence, renderTemplate, toFounderVoice, wordCount, MAX_WORDS } from "./template";
import { unsupportedTerms } from "./grounding";

const ctx: EmailContext = {
  profile: profileFactsSchema.parse({
    name: "Asha Verma",
    education: [{ institution: "IIT Guwahati", degree: "B.Tech", field: "Electrical Engineering", years: "2022 – 2026" }],
    projects: [{ name: "Rainfall Forecaster", summary: "Forecast district rainfall from IMD data." }],
    targetRoles: ["Data Scientist"],
  }),
  company: {
    name: "Smallest.ai",
    product: "Low-latency voice models",
    raise: "$13M",
    roundDate: "Jul 2026",
    stageRaw: "Series A",
    bestFitRole: "Data Scientist",
    teardownIdea: "Benchmark their latency against two open models on Indian accents.",
    milestones: ["$13M Series A led by Seligman Ventures (Jul 2026)"],
    sources: ["https://example.com/a", "https://example.com/b"],
  },
  person: { name: "Sudarshan Kamath", role: "Co-founder & CEO", sources: ["https://example.com/p"] },
  reasons: [
    { kind: "school", label: "IIT Guwahati", detail: "You: B.Tech at IIT Guwahati. Sudarshan also studied there.", points: 25 },
  ],
};

describe("renderTemplate", () => {
  it("opens with the strongest shared fact and addresses the founder by first name", () => {
    const d = renderTemplate(ctx, "direct", "outreach");
    expect(d.body.startsWith("Hi Sudarshan,")).toBe(true);
    expect(d.body).toContain("We share IIT Guwahati");
    expect(d.subject).toContain("IIT Guwahati");
  });

  it("stays under the word limit for every tone", () => {
    for (const tone of ["direct", "curious", "builder"] as const) {
      expect(renderTemplate(ctx, tone, "outreach").wordCount).toBeLessThanOrEqual(MAX_WORDS);
    }
  });

  it("rewrites the target-list note into second person", () => {
    const d = renderTemplate(ctx, "builder", "outreach");
    expect(d.body).toContain("benchmark your latency");
  });

  it("lists every fact it relies on, with sources for founder and company facts", () => {
    const d = renderTemplate(ctx, "direct", "outreach");
    const them = d.factsUsed.filter((f) => f.side !== "you");
    expect(them.length).toBeGreaterThan(0);
    expect(them.every((f) => f.source)).toBe(true);
  });

  it("passes its own grounding check", () => {
    const d = renderTemplate(ctx, "direct", "outreach");
    const corpus = [...d.factsUsed.map((f) => f.text), "Sudarshan Kamath", "Smallest.ai", "Asha Verma", "IIT Guwahati", "Data Scientist", d.subject].join(" ");
    expect(unsupportedTerms(d.body, corpus)).toEqual([]);
  });

  it("writes short follow-ups", () => {
    const d = renderTemplate(ctx, "direct", "follow_up");
    expect(d.subject.startsWith("Re:")).toBe(true);
    expect(wordCount(d.body)).toBeLessThan(80);
  });
});

describe("unsupportedTerms", () => {
  it("flags names and numbers that are not in the facts", () => {
    const flagged = unsupportedTerms("Loved your talk at Google I/O and your $50M raise", "Smallest.ai voice models $13M");
    expect(flagged).toEqual(expect.arrayContaining(["Google", "50"]));
    expect(flagged).not.toContain("13");
  });

  it("allows ordinary sentence starters", () => {
    expect(unsupportedTerms("Would you be open to a call? Thanks, Asha", "Asha")).toEqual([]);
  });
});

describe("offerSentence", () => {
  it("turns a labelled note into an offer", () => {
    expect(offerSentence("Review teardown: Play Store reviews vs Zepto.")).toBe(
      "Before asking for anything, I'd like to send you a short review teardown: Play Store reviews vs Zepto.",
    );
  });

  it("keeps instructions as instructions, in second person", () => {
    expect(offerSentence("Back-test their trigger logic for 10 districts.")).toBe(
      "Before asking for anything, I'd like to back-test your trigger logic for 10 districts and send you what I find.",
    );
  });

  it("offers nothing when the note says cold note only", () => {
    expect(offerSentence("Cold note only until you have read their product page: name one metric.")).toBe("");
  });
});

describe("toFounderVoice", () => {
  it("swaps the note's reader and subject", () => {
    expect(toFounderVoice("Cold note only until you have read their product page")).toBe("Cold note only until I have read your product page");
    expect(toFounderVoice("if you are in their city")).toBe("if I am in your city");
  });

  it("drops trailing advice to the user", () => {
    expect(offerSentence("Play Store review mining: complaints vs Groww; IPO-bound, so check for an intern programme.")).toBe(
      "Before asking for anything, I'd like to send you a short Play Store review mining: complaints vs Groww.",
    );
  });
});

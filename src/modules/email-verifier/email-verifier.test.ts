import { describe, expect, it } from "vitest";
import { generateCandidates, inferPattern, splitName } from "./patterns";
import { detectProvider, isRoleAccount } from "./risk";
import { scoreCandidates, type DomainCheck } from "./verify";

const check = (over: Partial<DomainCheck> = {}): DomainCheck => ({
  domain: "acme.in",
  lookup: "mx",
  mxHosts: ["aspmx.l.google.com"],
  provider: "google",
  providerLabel: "Google Workspace",
  catchAllRisk: "low",
  resolver: "dns",
  checkedAt: "2026-12-05T00:00:00.000Z",
  ...over,
});

describe("patterns", () => {
  it("generates the standard corporate patterns", () => {
    const addrs = generateCandidates("Radhika Patil", "acme.in").map((c) => c.address);
    expect(addrs).toEqual(
      expect.arrayContaining(["radhika@acme.in", "radhika.patil@acme.in", "rpatil@acme.in", "r.patil@acme.in"]),
    );
  });

  it("handles single-initial surnames without inventing a last name", () => {
    const addrs = generateCandidates("Ayyappan R", "acme.in").map((c) => c.address);
    expect(addrs).toContain("ayyappan@acme.in");
    expect(addrs).toContain("ayyappanr@acme.in");
    expect(addrs).not.toContain("ayyappan.r@acme.in");
  });

  it("strips accents and titles", () => {
    expect(splitName("Dr. Vidur Mahajan")).toEqual({ first: "vidur", last: "mahajan" });
  });

  it("infers the company pattern from one real address", () => {
    expect(inferPattern("k.shah@acme.in", "Karan Shah")).toBe("f.last");
    expect(inferPattern("hello@acme.in", "Karan Shah")).toBeNull();
  });
});

describe("risk", () => {
  it("detects providers from MX hosts", () => {
    expect(detectProvider([{ exchange: "acme-in.mail.protection.outlook.com", priority: 0 }])).toBe("microsoft");
    expect(detectProvider([{ exchange: "smtp.google.com", priority: 1 }])).toBe("google");
  });

  it("flags role accounts", () => {
    expect(isRoleAccount("founders@acme.in")).toBe(true);
    expect(isRoleAccount("karan@acme.in")).toBe(false);
  });
});

describe("scoreCandidates", () => {
  it("marks candidates MX verified when the domain has mail servers", () => {
    const v = scoreCandidates("Karan Shah", check());
    expect(v.candidates[0]).toMatchObject({ address: "karan@acme.in", status: "mx_verified" });
    expect(v.candidates[0].confidence).toBeGreaterThan(v.candidates.at(-1)!.confidence);
  });

  it("zeroes everything on a null-MX or missing domain", () => {
    for (const lookup of ["null_mx", "nxdomain"] as const) {
      const v = scoreCandidates("Karan Shah", check({ lookup, mxHosts: [], provider: null }));
      expect(v.candidates.every((c) => c.status === "invalid_domain" && c.confidence === 0)).toBe(true);
      expect(v.warnings.length).toBeGreaterThan(0);
    }
  });

  it("lets a known address override the priors", () => {
    const v = scoreCandidates("Karan Shah", check(), [{ email: "n.rao@acme.in", name: "Neha Rao" }]);
    expect(v.evidencePattern).toBe("f.last");
    expect(v.candidates[0]).toMatchObject({ address: "k.shah@acme.in", status: "pattern_matched", confidence: 90 });
  });

  it("lowers confidence and warns on catch-all prone providers", () => {
    const google = scoreCandidates("Karan Shah", check());
    const ms = scoreCandidates("Karan Shah", check({ provider: "microsoft", providerLabel: "Microsoft 365", catchAllRisk: "high" }));
    expect(ms.candidates[0].confidence).toBeLessThan(google.candidates[0].confidence);
    expect(ms.warnings.join(" ")).toMatch(/accept any recipient/);
  });
});

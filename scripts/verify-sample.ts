/**
 * Runs the email finder over every researched founder and writes
 * data/email-verification-report.json. This is the "real sample" the
 * methodology doc reports numbers from. It only does DNS lookups: no mail is
 * sent and no mailbox is probed.
 */
import fs from "node:fs";
import { checkDomain, scoreCandidates, type DomainCheck } from "../src/modules/email-verifier";
import { startupsFileSchema } from "../src/types/startup";

async function main() {
  const data = startupsFileSchema.parse(JSON.parse(fs.readFileSync("data/startups.json", "utf8")));
  const researched = data.companies.filter((c) => c.researchStatus === "researched");

  const checks = new Map<string, DomainCheck>();
  for (const c of researched) {
    if (!c.domain || checks.has(c.domain)) continue;
    checks.set(c.domain, await checkDomain(c.domain));
  }

  const people = researched.flatMap((c) =>
    c.people.map((p) => {
      const check = c.domain ? checks.get(c.domain) : undefined;
      const v = check ? scoreCandidates(p.name, check) : null;
      const best = v?.candidates[0];
      return {
        company: c.name,
        person: p.name,
        domain: c.domain,
        domainConfirmed: c.domainVerified,
        dns: check?.lookup ?? "no_domain",
        provider: check?.providerLabel ?? null,
        // Only the pattern is written: this file is public, and guessed personal addresses should not be.
        bestPattern: best?.pattern ?? null,
        confidence: best?.confidence ?? 0,
        status: best?.status ?? "no_domain",
      };
    }),
  );

  const count = <T,>(xs: T[], key: (x: T) => string) =>
    xs.reduce<Record<string, number>>((acc, x) => ((acc[key(x)] = (acc[key(x)] ?? 0) + 1), acc), {});

  const domains = [...checks.values()];
  const summary = {
    generatedAt: new Date().toISOString(),
    companiesResearched: researched.length,
    founders: people.length,
    domainsChecked: domains.length,
    dnsOutcome: count(domains, (d) => d.lookup),
    providers: count(domains.filter((d) => d.provider), (d) => d.providerLabel ?? "unknown"),
    resolver: count(domains, (d) => d.resolver),
    foundersByStatus: count(people, (p) => p.status),
    foundersWithSendableGuess: people.filter((p) => p.status === "mx_verified" || p.status === "pattern_matched").length,
  };

  fs.writeFileSync("data/email-verification-report.json", JSON.stringify({ summary, people }, null, 2) + "\n");
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

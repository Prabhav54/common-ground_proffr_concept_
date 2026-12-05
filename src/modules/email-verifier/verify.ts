import { lookupDomain, type DomainLookup } from "./dns";
import { generateCandidates, inferPattern, PATTERN_PRIORS, type PatternId } from "./patterns";
import { CATCH_ALL_LIKELIHOOD, PROVIDER_LABELS, detectProvider, isFreeMail, type MailProvider } from "./risk";

export type VerificationStatus = "mx_verified" | "pattern_matched" | "unverified" | "invalid_domain";

export const STATUS_TEXT: Record<VerificationStatus, string> = {
  mx_verified: "MX verified",
  pattern_matched: "Pattern matched",
  unverified: "Unverified",
  invalid_domain: "Invalid domain",
};

export type DomainCheck = {
  domain: string;
  lookup: DomainLookup["status"];
  mxHosts: string[];
  provider: MailProvider | null;
  providerLabel: string | null;
  catchAllRisk: "low" | "medium" | "high" | null;
  resolver: "dns" | "doh";
  checkedAt: string;
};

export type ScoredCandidate = {
  address: string;
  pattern: PatternId;
  confidence: number;
  status: VerificationStatus;
};

export type PersonVerification = {
  domain: DomainCheck;
  candidates: ScoredCandidate[];
  evidencePattern: PatternId | null;
  warnings: string[];
};

export async function checkDomain(domain: string): Promise<DomainCheck> {
  const lookup = await lookupDomain(domain);
  const provider = lookup.status === "mx" ? detectProvider(lookup.records) : null;
  return {
    domain,
    lookup: lookup.status,
    mxHosts: lookup.records.map((r) => r.exchange),
    provider,
    providerLabel: provider ? PROVIDER_LABELS[provider] : null,
    catchAllRisk: provider ? CATCH_ALL_LIKELIHOOD[provider] : null,
    resolver: lookup.via,
    checkedAt: new Date().toISOString(),
  };
}

type Evidence = { email: string; name: string };

/**
 * Scores address guesses for one person. Confidence is a 0-100 number built
 * from three things: the pattern prior, whether the domain can receive mail,
 * and whether a known real address at the domain confirms the pattern.
 */
export function scoreCandidates(
  fullName: string,
  check: DomainCheck,
  evidence: Evidence[] = [],
): PersonVerification {
  const warnings: string[] = [];
  const domainOk = check.lookup === "mx" || check.lookup === "a_only";

  const evidencePattern =
    evidence
      .filter((e) => e.email.toLowerCase().endsWith(`@${check.domain.toLowerCase()}`))
      .map((e) => inferPattern(e.email, e.name))
      .find((p): p is PatternId => p !== null) ?? null;

  if (isFreeMail(check.domain)) warnings.push("Free-mail domain: guessed addresses here are almost never right.");
  if (check.lookup === "null_mx") warnings.push("The domain publishes a null MX record and accepts no mail.");
  if (check.lookup === "nxdomain") warnings.push("The domain does not exist in DNS.");
  if (check.lookup === "a_only") warnings.push("No MX record; mail would go to the web host, which often bounces.");
  if (check.lookup === "error") warnings.push("DNS lookup failed; try again.");
  if (check.catchAllRisk === "high") {
    warnings.push(`${check.providerLabel} domains often accept any recipient, so a mailbox probe cannot confirm an address.`);
  }

  const topPrior = Math.max(...Object.values(PATTERN_PRIORS));
  const candidates = generateCandidates(fullName, check.domain).map((c): ScoredCandidate => {
    let confidence: number;
    let status: VerificationStatus;
    if (!domainOk) {
      confidence = 0;
      status = check.lookup === "error" ? "unverified" : "invalid_domain";
    } else if (evidencePattern) {
      confidence = c.pattern === evidencePattern ? 90 : 5;
      status = c.pattern === evidencePattern ? "pattern_matched" : "unverified";
    } else {
      // Up to 60 from the prior, +15 when real MX records exist, -10 when catch-all is likely.
      confidence = Math.round((c.prior / topPrior) * 60);
      if (check.lookup === "mx") confidence += 15;
      if (check.catchAllRisk === "high") confidence -= 10;
      status = check.lookup === "mx" ? "mx_verified" : "unverified";
    }
    return { address: c.address, pattern: c.pattern, confidence: Math.max(0, Math.min(100, confidence)), status };
  });

  candidates.sort((a, b) => b.confidence - a.confidence);
  return { domain: check, candidates, evidencePattern, warnings };
}

export async function verifyPerson(fullName: string, domain: string, evidence: Evidence[] = []) {
  return scoreCandidates(fullName, await checkDomain(domain), evidence);
}

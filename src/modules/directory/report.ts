import report from "../../../data/email-verification-report.json";

/** Summary of the last `npm run verify:sample` run: DNS outcomes for every researched founder. */
export type VerificationSummary = {
  generatedAt: string;
  companiesResearched: number;
  founders: number;
  domainsChecked: number;
  dnsOutcome: Record<string, number>;
  providers: Record<string, number>;
  foundersByStatus: Record<string, number>;
  foundersWithSendableGuess: number;
};

export function verificationSummary(): VerificationSummary {
  return report.summary as VerificationSummary;
}


/**
 * Mailbox probe for one address, for use from a machine with outbound port 25
 * (a small VPS). It never sends a message: it stops after RCPT TO.
 *
 *   npx tsx scripts/smtp-probe.ts someone@company.com
 *
 * Use sparingly and only on addresses you have a reason to check. Repeated
 * probing gets an IP blocklisted, and some providers treat it as abuse.
 */
import { lookupDomain } from "../src/modules/email-verifier";
import { probeMailbox } from "../src/modules/email-verifier/smtp-probe";

async function main() {
  const address = process.argv[2];
  if (!address?.includes("@")) {
    console.error("usage: npx tsx scripts/smtp-probe.ts name@domain.com");
    process.exit(1);
  }
  const lookup = await lookupDomain(address.split("@")[1]);
  if (lookup.status !== "mx") {
    console.log({ address, result: "no usable MX", dns: lookup.status });
    return;
  }
  const result = await probeMailbox(lookup.records[0].exchange, address);
  console.log({ address, mx: lookup.records[0].exchange, ...result });
}

main();

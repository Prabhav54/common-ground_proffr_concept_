/**
 * The send guard. Every test send passes through here, and it is the only
 * thing between a draft and a real inbox, so it is strict and unit-tested:
 *  1. the recipient must be the user's own declared test address;
 *  2. it may not sit on any startup domain in the database;
 *  3. it may not be any address the email finder generated.
 */
export type GuardInput = {
  recipient: string;
  declaredTestEmail: string | null;
  blockedDomains: Iterable<string>;
  generatedAddresses?: Iterable<string>;
};

export type GuardResult = { ok: true } | { ok: false; reason: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function domainOf(address: string): string {
  return address.split("@")[1]?.toLowerCase() ?? "";
}

function isSameOrSubdomain(domain: string, blocked: string): boolean {
  return domain === blocked || domain.endsWith(`.${blocked}`);
}

/** Checks whether an address may be saved as the user's test inbox. */
export function checkTestAddress(address: string, blockedDomains: Iterable<string>): GuardResult {
  const a = address.trim().toLowerCase();
  if (!EMAIL.test(a)) return { ok: false, reason: "Enter a valid email address." };
  const d = domainOf(a);
  for (const blocked of blockedDomains) {
    if (blocked && isSameOrSubdomain(d, blocked.toLowerCase())) {
      return { ok: false, reason: `${d} belongs to a startup in the database. Use your own inbox.` };
    }
  }
  return { ok: true };
}

export function checkRecipient(input: GuardInput): GuardResult {
  const recipient = input.recipient.trim().toLowerCase();
  const declared = input.declaredTestEmail?.trim().toLowerCase() ?? "";

  if (!declared) return { ok: false, reason: "Set your own test address first." };
  if (recipient !== declared) {
    return { ok: false, reason: "Test sends can only go to the test address saved in your profile." };
  }
  const domainCheck = checkTestAddress(recipient, input.blockedDomains);
  if (!domainCheck.ok) return domainCheck;
  for (const generated of input.generatedAddresses ?? []) {
    if (generated.toLowerCase() === recipient) {
      return { ok: false, reason: "That is a founder address guess. Sending to founders is disabled." };
    }
  }
  return { ok: true };
}

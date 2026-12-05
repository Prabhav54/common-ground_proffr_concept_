import type { MxRecord } from "./dns";

export type MailProvider = "google" | "microsoft" | "zoho" | "forwarder" | "hosting" | "other";

const PROVIDER_RULES: [MailProvider, RegExp][] = [
  ["google", /(aspmx\.l\.google\.com|smtp\.google\.com|googlemail\.com)$/i],
  ["microsoft", /mail\.protection\.outlook\.com$/i],
  ["zoho", /zoho\.(com|in|eu)$/i],
  ["forwarder", /(forwardemail\.net|mail-forwarder\.io|registrar-servers\.com|improvmx\.com)$/i],
  ["hosting", /(secureserver\.net|mailhostbox\.com|hostinger\.com|titan\.email|ionos\.|spacemail\.com|mailer91\.com)/i],
];

export const PROVIDER_LABELS: Record<MailProvider, string> = {
  google: "Google Workspace",
  microsoft: "Microsoft 365",
  zoho: "Zoho Mail",
  forwarder: "Mail forwarder",
  hosting: "Shared hosting mail",
  other: "Self-hosted / other",
};

export function detectProvider(records: MxRecord[]): MailProvider | null {
  const host = records[0]?.exchange;
  if (!host) return null;
  for (const [provider, re] of PROVIDER_RULES) if (re.test(host)) return provider;
  return "other";
}

/**
 * How far an SMTP "does this mailbox exist" check can be trusted, by provider.
 * Microsoft 365 tenants commonly accept every recipient; Google answers
 * honestly for most Workspace domains; forwarders say nothing useful.
 */
export const CATCH_ALL_LIKELIHOOD: Record<MailProvider, "low" | "medium" | "high"> = {
  google: "low",
  microsoft: "high",
  zoho: "medium",
  forwarder: "high",
  hosting: "medium",
  other: "medium",
};

const ROLE_PREFIXES = ["hello", "hi", "info", "contact", "team", "founders", "support", "help", "admin", "sales", "careers", "jobs", "hr", "press", "media"];
const FREE_MAIL = ["gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "icloud.com", "proton.me", "protonmail.com", "rediffmail.com"];

export function isRoleAccount(address: string): boolean {
  const local = address.split("@")[0]?.toLowerCase() ?? "";
  return ROLE_PREFIXES.includes(local);
}

export function isFreeMail(domain: string): boolean {
  return FREE_MAIL.includes(domain.toLowerCase());
}

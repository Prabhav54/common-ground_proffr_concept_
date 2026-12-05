import { promises as dns } from "node:dns";

export type MxRecord = { exchange: string; priority: number };

export type DomainLookup =
  | { status: "mx"; records: MxRecord[]; via: Resolver }
  /** No MX, but an A record exists: RFC 5321 says mail goes to the host itself. */
  | { status: "a_only"; records: []; via: Resolver }
  /** The domain publishes "MX 0 ." (RFC 7505): it accepts no mail at all. */
  | { status: "null_mx"; records: []; via: Resolver }
  | { status: "nxdomain"; records: []; via: Resolver }
  | { status: "error"; records: []; via: Resolver; message: string };

type Resolver = "dns" | "doh";

const TIMEOUT_MS = 4000;
const NETWORK_ERRORS = new Set(["ECONNREFUSED", "ETIMEOUT", "EAI_AGAIN", "ESERVFAIL", "ECONNRESET", "ETIMEDOUT"]);

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) => setTimeout(() => reject(Object.assign(new Error("timeout"), { code: "ETIMEOUT" })), ms)),
  ]);
}

function classify(records: MxRecord[]): "mx" | "null_mx" {
  const isNull = records.length === 1 && (records[0].exchange === "" || records[0].exchange === ".");
  return isNull ? "null_mx" : "mx";
}

async function viaSystemDns(domain: string): Promise<DomainLookup> {
  try {
    const records = (await withTimeout(dns.resolveMx(domain), TIMEOUT_MS)).sort((a, b) => a.priority - b.priority);
    if (records.length > 0) {
      return classify(records) === "null_mx"
        ? { status: "null_mx", records: [], via: "dns" }
        : { status: "mx", records, via: "dns" };
    }
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code ?? "";
    if (code === "ENOTFOUND") return { status: "nxdomain", records: [], via: "dns" };
    if (code !== "ENODATA") throw err;
  }
  try {
    const a = await withTimeout(dns.resolve4(domain), TIMEOUT_MS);
    if (a.length > 0) return { status: "a_only", records: [], via: "dns" };
  } catch {
    // fall through
  }
  return { status: "nxdomain", records: [], via: "dns" };
}

type DohAnswer = { type: number; data: string };
type DohResponse = { Status: number; Answer?: DohAnswer[] };

async function doh(name: string, type: "MX" | "A"): Promise<DohResponse> {
  const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`;
  const res = await fetch(url, { headers: { accept: "application/dns-json" }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`DoH HTTP ${res.status}`);
  return (await res.json()) as DohResponse;
}

async function viaDoh(domain: string): Promise<DomainLookup> {
  const mx = await doh(domain, "MX");
  if (mx.Status === 3) return { status: "nxdomain", records: [], via: "doh" };
  const records = (mx.Answer ?? [])
    .filter((a) => a.type === 15)
    .map((a) => {
      const [priority, exchange = ""] = a.data.split(" ");
      return { priority: Number(priority), exchange: exchange.replace(/\.$/, "") || "." };
    })
    .sort((a, b) => a.priority - b.priority);
  if (records.length > 0) {
    return classify(records) === "null_mx"
      ? { status: "null_mx", records: [], via: "doh" }
      : { status: "mx", records, via: "doh" };
  }
  const a = await doh(domain, "A");
  if ((a.Answer ?? []).some((x) => x.type === 1)) return { status: "a_only", records: [], via: "doh" };
  return { status: "nxdomain", records: [], via: "doh" };
}

/**
 * Looks up mail servers with the system resolver. Some networks (sandboxes,
 * locked-down CI) block port 53, so a network failure falls back to Cloudflare
 * DNS-over-HTTPS. Only the domain name is sent, never an address.
 */
export async function lookupDomain(domain: string): Promise<DomainLookup> {
  try {
    return await viaSystemDns(domain);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code ?? "";
    if (!NETWORK_ERRORS.has(code)) {
      return { status: "error", records: [], via: "dns", message: (err as Error).message };
    }
  }
  try {
    return await viaDoh(domain);
  } catch (err) {
    return { status: "error", records: [], via: "doh", message: (err as Error).message };
  }
}

import type { Metadata } from "next";
import { AtSign, Globe, Lock, Search, Server } from "lucide-react";
import { Crumbs, TopBar } from "@/components/ui";
import { verificationSummary } from "@/modules/directory/report";

export const metadata: Metadata = { title: "How emails are found" };

const STEPS = [
  {
    icon: <Search size={16} />,
    title: "Find the founder and the company domain",
    text: "Names and roles come from funding news, company about pages and investor portfolios, each with a source link. The domain is checked against the company's own site, because obvious guesses are often someone else's business.",
    cost: "Free, but it's the slow part",
  },
  {
    icon: <AtSign size={16} />,
    title: "Generate address patterns",
    text: "first, first.last, firstlast, flast, f.last and a few more, each with a prior. One real public address at the company (a blog post, a commit, a press release) pins the pattern and outranks every guess.",
    cost: "Free",
  },
  {
    icon: <Globe size={16} />,
    title: "Check the domain takes mail",
    text: "MX lookup through the system resolver, falling back to DNS-over-HTTPS. Outcomes: accepts mail, A record only, null MX (takes no mail), or the domain doesn't exist.",
    cost: "Free",
  },
  {
    icon: <Server size={16} />,
    title: "Read the mail provider",
    text: "The MX host tells you Google Workspace, Microsoft 365, Zoho or shared hosting. Microsoft tenants often accept any recipient, so a mailbox check there proves little. Google usually answers honestly.",
    cost: "Free",
  },
  {
    icon: <Lock size={16} />,
    title: "Optional: ask the mail server",
    text: "A script connects on port 25 and asks RCPT TO for the guess and for a random address at the same domain, then hangs up before anything is sent. If both are accepted the domain is catch-all and the answer is 'unknown'. Hosting platforms block port 25, so this runs from a small server.",
    cost: "About $5 a month for a server",
  },
];

const COSTS = [
  { route: "This tool (DIY)", cost: "≈ $0", note: "DNS checks are free; free hosting and database tiers cover a demo" },
  { route: "+ mailbox checks", cost: "≈ $5 / month", note: "small server with port 25 open; throttle to stay off blocklists" },
  { route: "Verification service only", cost: "≈ $4 – 9", note: "MillionVerifier, NeverBounce or ZeroBounce, after you have guesses" },
  { route: "Finder + verifier (Hunter)", cost: "≈ $25 – 37", note: "credits for finding, half a credit per verification" },
];

const DNS_LABEL: Record<string, string> = { mx: "MX records", a_only: "A record only", null_mx: "Null MX", nxdomain: "Doesn't resolve" };

const STATUS_LABEL: Record<string, string> = {
  mx_verified: "Domain takes mail",
  unverified: "Domain unclear",
  no_domain: "No domain found",
  invalid_domain: "Domain takes no mail",
};

export default function MethodPage() {
  const v = verificationSummary();
  const dns = Object.entries(v.dnsOutcome).sort((a, b) => b[1] - a[1]);
  const maxDns = dns[0]?.[1] ?? 1;
  const providers = Object.entries(v.providers).sort((a, b) => b[1] - a[1]);
  const maxProvider = providers[0]?.[1] ?? 1;

  return (
    <>
      <TopBar>
        <Crumbs items={[{ label: "How emails are found" }]} />
      </TopBar>
      <div className="max-w-6xl px-10 pb-16 pt-10">
        <h1 className="font-display text-[52px] leading-[1.05]">
          Finding a founder&apos;s email costs almost nothing.
          <br />
          <span className="text-muted">Finding the right founder is the work.</span>
        </h1>

        {/* Real sample */}
        <section className="mt-10 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="rounded-xl border border-line bg-card shadow-card p-6">
            <h2 className="text-[15px] font-semibold">On the real sample</h2>
            <p className="text-xs text-muted">
              {v.founders} founders at {v.companiesResearched} startups · run {new Date(v.generatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
            </p>
            <div className="mt-5 flex items-end gap-3">
              <span className="font-display text-[84px] leading-none text-accent">{v.foundersWithSendableGuess}</span>
              <span className="pb-2 text-[13px] leading-snug text-muted">
                of {v.founders} founders have a best-guess
                <br />
                address on a domain that takes mail
              </span>
            </div>
            <ul className="mt-6 grid gap-2">
              {Object.entries(v.foundersByStatus).map(([k, n]) => (
                <li key={k} className="grid grid-cols-[170px_1fr_32px] items-center gap-3 text-xs">
                  <span className="text-muted">{STATUS_LABEL[k] ?? k}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-raised">
                    <span className={`block h-full ${k === "mx_verified" ? "bg-accent" : "bg-line-strong"}`} style={{ width: `${(n / v.founders) * 100}%` }} />
                  </span>
                  <span className="text-right font-mono">{n}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-faint">
              &ldquo;Takes mail&rdquo; means the domain has MX records, not that the mailbox exists. Only the pattern is stored, never the guessed address.
            </p>
          </div>

          <div className="grid gap-4">
            <div className="rounded-xl border border-line bg-card shadow-card p-6">
              <h2 className="text-[15px] font-semibold">Mail providers</h2>
              <ul className="mt-4 grid gap-2">
                {providers.map(([name, n]) => (
                  <li key={name} className="grid grid-cols-[150px_1fr_32px] items-center gap-3 text-xs">
                    <span className="text-muted">{name}</span>
                    <span className="h-4 overflow-hidden rounded-sm bg-raised">
                      <span className="block h-full rounded-sm bg-ink" style={{ width: `${(n / maxProvider) * 100}%` }} />
                    </span>
                    <span className="text-right font-mono">{n}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-line bg-card shadow-card p-6">
              <h2 className="text-[15px] font-semibold">Company domains ({v.domainsChecked})</h2>
              <ul className="mt-4 grid gap-2">
                {dns.map(([k, n]) => (
                  <li key={k} className="grid grid-cols-[150px_1fr_32px] items-center gap-3 text-xs">
                    <span className="text-muted">{DNS_LABEL[k] ?? k}</span>
                    <span className="h-4 overflow-hidden rounded-sm bg-raised">
                      <span className="block h-full rounded-sm bg-muted" style={{ width: `${(n / maxDns) * 100}%` }} />
                    </span>
                    <span className="text-right font-mono">{n}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-faint">Checked with DNS-over-HTTPS, which sends only the domain name.</p>
            </div>
          </div>
        </section>

        {/* Pipeline */}
        <section className="mt-12">
          <h2 className="font-display text-[34px] leading-tight">The five steps</h2>
          <ol className="mt-6 grid gap-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="grid grid-cols-[48px_minmax(0,1fr)_200px] items-start gap-4 rounded-xl border border-line bg-card shadow-card p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-accent/50 font-mono text-[14px] text-accent">{i + 1}</span>
                <div>
                  <div className="flex items-center gap-2 text-[15px] font-semibold">
                    <span className="text-faint">{s.icon}</span>
                    {s.title}
                  </div>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">{s.text}</p>
                </div>
                <div className="text-right text-xs text-muted">{s.cost}</div>
              </li>
            ))}
          </ol>
        </section>

        {/* Costs */}
        <section className="mt-12">
          <h2 className="font-display text-[34px] leading-tight">What it costs per 1,000 founders</h2>
          <div className="mt-6 overflow-hidden rounded-xl border border-line bg-card shadow-card">
            {COSTS.map((c, i) => (
              <div key={c.route} className={`grid grid-cols-[minmax(0,1fr)_160px_minmax(0,1.4fr)] items-center gap-4 px-5 py-4 ${i ? "border-t border-line" : ""}`}>
                <span className="text-[14px] font-medium">{c.route}</span>
                <span className={`font-mono text-[18px] ${i === 0 ? "text-accent" : ""}`}>{c.cost}</span>
                <span className="text-[13px] text-muted">{c.note}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 max-w-3xl text-[13px] text-muted">
            Vendor prices are from their public pricing pages and change often. The real cost at 1,000 founders is research time: finding the right people and their domain,
            which is what a funding-news pipeline would automate.
          </p>
        </section>
      </div>
    </>
  );
}

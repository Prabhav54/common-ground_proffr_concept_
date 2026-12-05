"use client";

import { useState } from "react";
import { Button, Card, CardHeader, Chip, Input, Notice } from "@/components/ui";
import type { PersonVerification, VerificationStatus } from "@/modules/email-verifier";

type Result = PersonVerification & { domainVerified: boolean };

const STATUS: Record<VerificationStatus, { label: string; tone: "good" | "accent" | "warn" | "bad" }> = {
  pattern_matched: { label: "Pattern matched", tone: "good" },
  mx_verified: { label: "MX verified", tone: "accent" },
  unverified: { label: "Unverified", tone: "warn" },
  invalid_domain: { label: "Invalid domain", tone: "bad" },
};

const LOOKUP_TEXT: Record<string, string> = {
  mx: "MX records found",
  a_only: "No MX; A record only",
  null_mx: "Null MX: accepts no mail",
  nxdomain: "Domain does not resolve",
  error: "Lookup failed",
};

export type EmailFinderResult = Result;

/** The first check runs on the server (cached per domain); re-checks run from here. */
export function EmailFinder({ personId, domain, initial }: { personId: string; domain: string | null; initial: Result | null }) {
  const [result, setResult] = useState<Result | null>(initial);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [evidence, setEvidence] = useState({ name: "", email: "" });

  async function run(opts: { fresh?: boolean; withEvidence?: boolean } = {}) {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/verify-email", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        personId,
        fresh: opts.fresh ?? false,
        evidence: opts.withEvidence && evidence.email && evidence.name ? evidence : undefined,
      }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return setError(data.error ?? "Check failed.");
    setResult(data);
  }

  const d = result?.domain;

  return (
    <Card>
      <CardHeader
        title="Email finder"
        meta="Pattern guesses checked against DNS. Shown for the method; nothing is sent to these addresses."
        action={
          domain && (
            <Button variant="ghost" onClick={() => run({ fresh: true })} disabled={loading}>
              {loading ? "Checking…" : "Re-check"}
            </Button>
          )
        }
      />
      <div className="grid gap-3 p-4">
        {!domain && <Notice tone="warn">No verified company domain on file, so there is nothing to check.</Notice>}
        {error && <Notice tone="bad">{error}</Notice>}
        {d && (
          <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1 text-[13px]">
            <dt className="text-muted">Domain</dt>
            <dd className="font-mono">
              {d.domain} {!result.domainVerified && <Chip tone="warn">domain not confirmed</Chip>}
            </dd>
            <dt className="text-muted">DNS</dt>
            <dd className="font-mono">
              {LOOKUP_TEXT[d.lookup]} <span className="text-faint">via {d.resolver === "doh" ? "DNS-over-HTTPS" : "system DNS"}</span>
            </dd>
            {d.mxHosts.length > 0 && (
              <>
                <dt className="text-muted">MX</dt>
                <dd className="truncate font-mono text-xs leading-5">{d.mxHosts.slice(0, 2).join(", ")}</dd>
              </>
            )}
            {d.providerLabel && (
              <>
                <dt className="text-muted">Provider</dt>
                <dd>
                  {d.providerLabel} <span className="text-xs text-muted">· catch-all risk {d.catchAllRisk}</span>
                </dd>
              </>
            )}
            <dt className="text-muted">Checked</dt>
            <dd className="font-mono text-xs leading-5">{new Date(d.checkedAt).toLocaleString("en-IN")}</dd>
          </dl>
        )}

        {result?.warnings.map((w) => (
          <Notice key={w} tone="warn">
            {w}
          </Notice>
        ))}

        {result && result.candidates.length > 0 && (
          <table className="w-full text-left text-[13px]">
            <thead className="text-xs text-muted">
              <tr>
                <th className="py-1 font-normal">Address</th>
                <th className="py-1 font-normal">Pattern</th>
                <th className="py-1 text-right font-normal">Conf.</th>
                <th className="py-1 pl-3 font-normal">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {result.candidates.slice(0, 6).map((c) => (
                <tr key={c.address}>
                  <td className="break-all py-1.5 pr-2 font-mono text-xs">{c.address}</td>
                  <td className="py-1.5 font-mono text-xs text-muted">{c.pattern}</td>
                  <td className="py-1.5 text-right font-mono text-xs tabular-nums">{c.confidence}</td>
                  <td className="py-1.5 pl-3">
                    <Chip tone={STATUS[c.status].tone}>{STATUS[c.status].label}</Chip>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {domain && (
          <details className="text-[13px]">
            <summary className="cursor-pointer text-muted hover:text-ink">Know a real address at this company?</summary>
            <p className="mt-2 text-xs text-muted">
              One public address (from a blog post, GitHub commit or press release) tells you the pattern the company uses. It is used for
              this check only and is not saved.
            </p>
            <div className="mt-2 flex gap-2">
              <Input
                className="w-36"
                placeholder="Their name"
                value={evidence.name}
                onChange={(e) => setEvidence({ ...evidence, name: e.target.value })}
              />
              <Input
                className="flex-1"
                placeholder={`name@${domain}`}
                value={evidence.email}
                onChange={(e) => setEvidence({ ...evidence, email: e.target.value })}
              />
              <Button onClick={() => run({ withEvidence: true })} disabled={loading || !evidence.email || !evidence.name}>
                Apply
              </Button>
            </div>
          </details>
        )}

        <p className="text-xs leading-relaxed text-muted">
          A mailbox-level check (SMTP RCPT) needs outbound port 25, which this host blocks. It runs from the local script described in the
          README.
        </p>
      </div>
    </Card>
  );
}

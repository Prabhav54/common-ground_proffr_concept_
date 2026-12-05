"use client";

import { useState } from "react";
import { AtSign, Check, Globe, Lock, Mail, RefreshCw, Server, X } from "lucide-react";
import { Button, Chip, Input, Notice, type Tone } from "@/components/ui";
import type { PersonVerification, VerificationStatus } from "@/modules/email-verifier";

type Result = PersonVerification & { domainVerified: boolean };
export type EmailFinderResult = Result;

const STATUS: Record<VerificationStatus, { label: string; tone: Tone }> = {
  pattern_matched: { label: "Pattern matched", tone: "good" },
  mx_verified: { label: "MX verified", tone: "accent" },
  unverified: { label: "Unverified", tone: "warn" },
  invalid_domain: { label: "Invalid domain", tone: "bad" },
};

const LOOKUP_TEXT: Record<string, string> = {
  mx: "Accepts mail",
  a_only: "No MX, A record only",
  null_mx: "Null MX: takes no mail",
  nxdomain: "Domain does not resolve",
  error: "Lookup failed",
};

type StepState = "done" | "warn" | "fail" | "locked";

const STEP_STYLE: Record<StepState, string> = {
  done: "border-accent/40 bg-accent-soft text-accent",
  warn: "border-warn/40 bg-warn-soft text-warn",
  fail: "border-bad/40 bg-bad-soft text-bad",
  locked: "border-line-strong bg-raised text-faint",
};

/** One rung of the ladder: what was checked, what came back. */
function Step({ state, icon, title, detail, last }: { state: StepState; icon: React.ReactNode; title: string; detail: React.ReactNode; last?: boolean }) {
  return (
    <li className="relative flex gap-3 pb-4 last:pb-0">
      {!last && <span className="absolute left-[13px] top-7 h-[calc(100%-20px)] w-px bg-line-strong" />}
      <span className={`z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${STEP_STYLE[state]}`}>
        {state === "done" ? <Check size={13} /> : state === "fail" ? <X size={13} /> : state === "locked" ? <Lock size={12} /> : icon}
      </span>
      <div className="min-w-0 pt-0.5">
        <div className="flex items-center gap-1.5 text-[13px] font-medium">
          <span className="text-faint">{icon}</span>
          {title}
        </div>
        <div className="text-xs leading-relaxed text-muted">{detail}</div>
      </div>
    </li>
  );
}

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
  const best = result?.candidates[0];
  const mailOk = d?.lookup === "mx";

  return (
    <section className="rounded-lg border border-line bg-card">
      <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <h2 className="flex items-center gap-2 text-[13px] font-semibold">
            <Mail size={14} className="text-accent" />
            Email finder
          </h2>
          <p className="mt-0.5 text-xs text-muted">How the address would be found. Nothing is ever sent to it.</p>
        </div>
        {domain && (
          <Button variant="ghost" onClick={() => run({ fresh: true })} disabled={loading} aria-label="Re-check">
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          </Button>
        )}
      </div>

      <div className="grid gap-4 p-4">
        {!domain && <Notice tone="warn">No company domain on file, so there is nothing to check.</Notice>}
        {error && <Notice tone="bad">{error}</Notice>}

        {best && d && (
          <div className="rounded-lg border border-line bg-panel p-3">
            <div className="text-[11px] uppercase tracking-wide text-faint">Best guess</div>
            <div className="mt-1 break-all font-mono text-[15px]">{best.address}</div>
            <div className="mt-2 flex items-center gap-2">
              <Chip tone={STATUS[best.status].tone}>{STATUS[best.status].label}</Chip>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                <div className="h-full bg-accent" style={{ width: `${best.confidence}%` }} />
              </div>
              <span className="font-mono text-xs text-muted">{best.confidence}</span>
            </div>
          </div>
        )}

        {d && (
          <ol>
            <Step
              state="done"
              icon={<AtSign size={12} />}
              title="Name patterns"
              detail={result.evidencePattern ? `Pinned to ${result.evidencePattern} by a real address you gave.` : `${result.candidates.length} guesses, ranked by how common each pattern is.`}
            />
            <Step
              state={mailOk ? "done" : d.lookup === "a_only" ? "warn" : "fail"}
              icon={<Globe size={12} />}
              title={`${d.domain}${result.domainVerified ? "" : " (unconfirmed)"}`}
              detail={<>{LOOKUP_TEXT[d.lookup]} · via {d.resolver === "doh" ? "DNS-over-HTTPS" : "system DNS"}</>}
            />
            <Step
              state={!d.provider ? "locked" : d.catchAllRisk === "high" ? "warn" : "done"}
              icon={<Server size={12} />}
              title={d.providerLabel ?? "Mail provider"}
              detail={d.provider ? <>Catch-all risk {d.catchAllRisk} · <span className="font-mono">{d.mxHosts[0]}</span></> : "Unknown without MX records."}
            />
            <Step
              state="locked"
              icon={<Lock size={12} />}
              title="Mailbox check"
              detail="Needs outbound port 25, which this host blocks. Runs from the SMTP probe script on a small server."
              last
            />
          </ol>
        )}

        {result?.warnings.map((w) => (
          <Notice key={w} tone="warn">{w}</Notice>
        ))}

        {result && result.candidates.length > 1 && (
          <div>
            <div className="mb-1.5 text-xs font-medium text-muted">Other guesses</div>
            <ul className="divide-y divide-line rounded-md border border-line">
              {result.candidates.slice(1, 6).map((c) => (
                <li key={c.address} className="flex items-center gap-2 px-2.5 py-1.5">
                  <span className="min-w-0 flex-1 truncate font-mono text-xs" title={c.address}>{c.address}</span>
                  <span className="font-mono text-[11px] text-faint">{c.pattern}</span>
                  <span className="w-6 text-right font-mono text-xs tabular-nums text-muted">{c.confidence}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {domain && (
          <details className="text-[13px]">
            <summary className="cursor-pointer text-muted hover:text-ink">Know a real address at this company?</summary>
            <p className="mt-2 text-xs text-muted">
              One public address (a blog post, GitHub commit or press release) shows the pattern the company uses. It&apos;s used for this check only and not saved.
            </p>
            <div className="mt-2 grid gap-2">
              <Input placeholder="Their name" value={evidence.name} onChange={(e) => setEvidence({ ...evidence, name: e.target.value })} />
              <div className="flex gap-2">
                <Input className="min-w-0 flex-1" placeholder={`name@${domain}`} value={evidence.email} onChange={(e) => setEvidence({ ...evidence, email: e.target.value })} />
                <Button onClick={() => run({ withEvidence: true })} disabled={loading || !evidence.email || !evidence.name}>Apply</Button>
              </div>
            </div>
          </details>
        )}

        {d && <p className="font-mono text-[11px] text-faint">Checked {new Date(d.checkedAt).toLocaleString("en-IN")}</p>}
      </div>
    </section>
  );
}

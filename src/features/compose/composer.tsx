"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { AlertTriangle, Check, ExternalLink, FlaskConical, RefreshCw, Save, Send, ShieldCheck } from "lucide-react";
import { Button, Chip, Monogram, Notice, Select, SourceLink } from "@/components/ui";
import { unsupportedTerms } from "@/modules/email-generator/grounding";
import { MAX_WORDS, wordCount } from "@/modules/email-generator/template";
import type { Draft } from "@/modules/email-generator/types";
import { DRAFT_KINDS, TONES, TONE_LABELS, type DraftKind, type FactUsed, type Tone } from "@/types/outreach";

type Props = {
  personId: string;
  personName: string;
  companyName: string;
  testEmail: string | null;
  /** Names and labels the user may mention even if no fact lists them. */
  allowedExtra: string;
  /** The saved draft, or a fresh one written on the server for a first visit. */
  initial: { subject: string; body: string; tone: Tone; kind: DraftKind; provider: string; factsUsed: FactUsed[]; note?: string };
};

const KIND_LABELS: Record<DraftKind, string> = { outreach: "First email", follow_up: "Follow-up", thank_you: "Thank-you" };
const SIDE: Record<FactUsed["side"], { label: string; dot: string }> = {
  you: { label: "About you", dot: "bg-accent" },
  them: { label: "About them", dot: "bg-violet" },
  company: { label: "About the company", dot: "bg-sky" },
};

type SendState =
  { kind: "idle" } | { kind: "sending" } | { kind: "sent"; via: string; previewUrl: string | null } | { kind: "error"; message: string };

export function Composer({ personId, personName, companyName, testEmail, allowedExtra, initial }: Props) {
  const [tone, setTone] = useState<Tone>(initial.tone);
  const [kind, setKind] = useState<DraftKind>(initial.kind);
  const [subject, setSubject] = useState(initial.subject);
  const [body, setBody] = useState(initial.body);
  const [facts, setFacts] = useState<FactUsed[]>(initial.factsUsed);
  const [provider, setProvider] = useState(initial.provider);
  const [note, setNote] = useState<string | null>(initial.note ?? null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [send, setSend] = useState<SendState>({ kind: "idle" });

  const generate = useCallback(
    async (t: Tone, k: DraftKind) => {
      setGenerating(true);
      setError(null);
      const res = await fetch("/api/generate-email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ personId, tone: t, kind: k }),
      });
      const data = (await res.json()) as Draft & { error?: string };
      setGenerating(false);
      if (!res.ok) return setError(data.error ?? "Could not write a draft.");
      setSubject(data.subject);
      setBody(data.body);
      setFacts(data.factsUsed);
      setProvider(data.provider);
      setNote(data.note ?? null);
      setSend({ kind: "idle" });
    },
    [personId],
  );

  const corpus = useMemo(() => `${facts.map((f) => f.text).join(" ")} ${allowedExtra}`, [facts, allowedExtra]);
  const flagged = useMemo(() => (body ? unsupportedTerms(`${subject} ${body}`, corpus) : []), [subject, body, corpus]);
  const words = wordCount(body);
  const tooLong = words > MAX_WORDS + 15;

  const payload = () => ({ personId, subject, body, tone, kind, provider, factsUsed: facts });

  async function saveDraft() {
    setError(null);
    const res = await fetch("/api/outreach", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload()),
    });
    if (!res.ok) return setError((await res.json()).error);
    setSavedAt(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }));
  }

  async function sendTest() {
    if (!testEmail) return;
    setSend({ kind: "sending" });
    const res = await fetch("/api/outreach/send-test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...payload(), testRecipient: testEmail }),
    });
    const data = await res.json();
    if (!res.ok) return setSend({ kind: "error", message: data.error });
    setSend({ kind: "sent", via: data.via, previewUrl: data.previewUrl });
  }

  const grouped = (["you", "them", "company"] as const).map((side) => ({ side, items: facts.filter((f) => f.side === side) })).filter((g) => g.items.length);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="grid content-start gap-3">
        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-line-strong bg-card p-0.5" role="radiogroup" aria-label="Tone">
            {TONES.map((t) => (
              <button
                key={t}
                role="radio"
                aria-checked={tone === t}
                onClick={() => setTone(t)}
                className={`rounded-full px-3 py-1 text-xs transition-colors ${tone === t ? "bg-ink font-medium text-page" : "text-muted hover:text-ink"}`}
              >
                {TONE_LABELS[t]}
              </button>
            ))}
          </div>
          <Select value={kind} onChange={(e) => setKind(e.target.value as DraftKind)} aria-label="Email type">
            {DRAFT_KINDS.map((k) => (
              <option key={k} value={k}>{KIND_LABELS[k]}</option>
            ))}
          </Select>
          <Button onClick={() => generate(tone, kind)} disabled={generating}>
            <RefreshCw size={13} className={generating ? "animate-spin" : ""} />
            {generating ? "Writing…" : body ? "Rewrite" : "Write draft"}
          </Button>
          <span className="ml-auto font-mono text-[11px] text-faint">written by {provider === "ollama" ? "local model" : "template"}</span>
        </div>

        {note && <Notice tone="warn">{note}</Notice>}
        {error && <Notice tone="bad">{error}</Notice>}

        {/* The letter */}
        <section className="overflow-hidden rounded-xl border border-line-strong bg-card">
          <div className="flex items-center gap-1.5 border-b border-line bg-panel px-4 py-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            <span className="ml-3 text-xs text-muted">New message</span>
            <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-warn/30 bg-warn-soft px-2 py-0.5 text-[11px] text-warn">
              <FlaskConical size={11} /> test send only
            </span>
          </div>

          <div className="divide-y divide-line text-[13px]">
            <div className="flex items-center gap-3 px-4 py-2">
              <span className="w-14 text-faint">To</span>
              <span className="flex items-center gap-2">
                <Monogram name={personName} size={20} rounded="rounded-full" />
                {personName}, {companyName}
              </span>
              <span className="text-xs text-faint">(shown only, never emailed)</span>
            </div>
            <div className="flex items-center gap-3 px-4 py-2">
              <span className="w-14 text-faint">Test to</span>
              {testEmail ? (
                <span className="font-mono text-xs">{testEmail}</span>
              ) : (
                <Link href="/onboarding#test-inbox" className="text-accent underline">Set a test inbox first</Link>
              )}
            </div>
            <div className="flex items-center gap-3 px-4 py-1">
              <span className="w-14 text-faint">Subject</span>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                maxLength={160}
                aria-label="Subject"
                className="flex-1 bg-transparent py-1.5 font-medium focus:outline-none"
              />
            </div>
          </div>

          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={15}
            aria-label="Body"
            className="block w-full resize-y border-t border-line bg-card px-5 py-4 text-[14px] leading-7 focus:outline-none"
          />

          {/* Grounding strip */}
          <div
            className={`flex flex-wrap items-center gap-3 border-t px-4 py-2.5 text-xs ${
              flagged.length ? "border-warn/30 bg-warn-soft text-warn" : "border-good/20 bg-good-soft text-good"
            }`}
          >
            {flagged.length > 0 ? (
              <span className="flex items-center gap-1.5">
                <AlertTriangle size={13} />
                Not in your facts: <span className="font-mono">{flagged.slice(0, 6).join(", ")}</span>. Check these are true.
              </span>
            ) : (
              body && (
                <span className="flex items-center gap-1.5">
                  <ShieldCheck size={13} /> Every name and number is backed by a fact.
                </span>
              )
            )}
            <span className={`ml-auto font-mono ${tooLong ? "text-bad" : "text-muted"}`}>
              {words}/{MAX_WORDS} words
            </span>
          </div>

          <div className="flex items-center gap-2 border-t border-line px-4 py-3">
            {savedAt && (
              <span className="flex items-center gap-1 text-xs text-muted">
                <Check size={12} /> Saved {savedAt}
              </span>
            )}
            <div className="ml-auto flex gap-2">
              <Button onClick={saveDraft} disabled={!body || !subject}>
                <Save size={13} /> Save draft
              </Button>
              <Button variant="primary" onClick={sendTest} disabled={!testEmail || !body || !subject || send.kind === "sending"}>
                <Send size={13} />
                {send.kind === "sending" ? "Sending…" : "Send test to me"}
              </Button>
            </div>
          </div>
        </section>

        {send.kind === "sent" && (
          <Notice tone="good">
            Test sent to <span className="font-mono">{testEmail}</span>
            {send.via === "ethereal" ? " through an Ethereal test inbox (no real delivery). " : ". "}
            {send.previewUrl && (
              <a href={send.previewUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 underline">
                Open preview <ExternalLink size={11} />
              </a>
            )}{" "}
            · <Link href="/tracker" className="underline">See it in your outreach</Link>
          </Notice>
        )}
        {send.kind === "error" && <Notice tone="bad">{send.message}</Notice>}
      </div>

      {/* Facts rail */}
      <aside className="self-start rounded-lg border border-line bg-card">
        <div className="border-b border-line px-4 py-3">
          <h2 className="text-[13px] font-semibold">What the draft is allowed to say</h2>
          <p className="mt-0.5 text-xs text-muted">The writer only uses these. Facts about them link to the source.</p>
        </div>
        {grouped.length === 0 && <p className="px-4 py-6 text-center text-muted">Write a draft to see its facts.</p>}
        {grouped.map((g) => (
          <div key={g.side} className="border-b border-line px-4 py-3 last:border-b-0">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted">
              <span className={`h-1.5 w-1.5 rounded-full ${SIDE[g.side].dot}`} />
              {SIDE[g.side].label}
              <span className="font-mono text-faint">{g.items.length}</span>
            </div>
            <ul className="grid gap-2">
              {g.items.map((f) => (
                <li key={f.key} className="text-[13px] leading-snug">
                  {f.text}
                  {f.source && (
                    <div className="mt-0.5">
                      <SourceLink href={f.source} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
        {facts.length > 0 && (
          <div className="border-t border-line px-4 py-2.5">
            <Chip tone="neutral">{facts.length} facts</Chip>
          </div>
        )}
      </aside>
    </div>
  );
}

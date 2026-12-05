"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { Button, Card, CardHeader, Chip, Field, Input, Notice, Select, SourceLink, Textarea } from "@/components/ui";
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
const SIDE_LABELS: Record<FactUsed["side"], string> = { you: "You", them: "Them", company: "Company" };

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

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
          <div className="flex rounded-md border border-line-strong p-0.5" role="radiogroup" aria-label="Tone">
            {TONES.map((t) => (
              <button
                key={t}
                role="radio"
                aria-checked={tone === t}
                onClick={() => setTone(t)}
                className={`rounded px-2.5 py-1 text-xs ${tone === t ? "bg-accent text-white" : "text-ink hover:bg-page"}`}
              >
                {TONE_LABELS[t]}
              </button>
            ))}
          </div>
          <Select value={kind} onChange={(e) => setKind(e.target.value as DraftKind)} aria-label="Email type">
            {DRAFT_KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABELS[k]}
              </option>
            ))}
          </Select>
          <Button onClick={() => generate(tone, kind)} disabled={generating}>
            {generating ? "Writing…" : body ? "Rewrite" : "Write draft"}
          </Button>
          <span className="ml-auto font-mono text-xs text-muted">{provider === "ollama" ? "local model" : "template"}</span>
        </div>

        <div className="grid gap-3 p-4">
          {note && <Notice tone="warn">{note}</Notice>}
          {error && <Notice tone="bad">{error}</Notice>}
          <div className="grid grid-cols-[60px_1fr] items-center gap-x-3 gap-y-2 text-[13px]">
            <span className="text-muted">To</span>
            <span>
              {personName}, {companyName} <Chip tone="warn">not sent to founder</Chip>
            </span>
            <span className="text-muted">Test to</span>
            <span className="font-mono text-xs">
              {testEmail ?? (
                <Link href="/onboarding" className="font-sans text-accent underline">
                  Set a test inbox first
                </Link>
              )}
            </span>
          </div>
          <Field label="Subject">
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={160} />
          </Field>
          <Field label="Body">
            <Textarea rows={14} value={body} onChange={(e) => setBody(e.target.value)} className="font-sans" />
          </Field>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className={`font-mono ${words > MAX_WORDS + 15 ? "text-bad" : "text-muted"}`}>{words} words</span>
            {flagged.length > 0 ? (
              <span className="text-warn">
                Not in your facts: <span className="font-mono">{flagged.slice(0, 6).join(", ")}</span>. Check these are true before sending.
              </span>
            ) : (
              body && <span className="text-good">Every name and number is backed by a fact.</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-line px-4 py-2.5">
          {savedAt && <span className="text-xs text-muted">Saved {savedAt}</span>}
          <div className="ml-auto flex gap-2">
            <Button onClick={saveDraft} disabled={!body || !subject}>
              Save draft
            </Button>
            <Button variant="primary" onClick={sendTest} disabled={!testEmail || !body || !subject || send.kind === "sending"}>
              {send.kind === "sending" ? "Sending…" : "Send test to me"}
            </Button>
          </div>
        </div>
        {send.kind === "sent" && (
          <div className="border-t border-line px-4 py-2.5">
            <Notice tone="good">
              Test sent to <span className="font-mono">{testEmail}</span>
              {send.via === "ethereal" ? " via an Ethereal test inbox (no real delivery). " : ". "}
              {send.previewUrl && (
                <a href={send.previewUrl} target="_blank" rel="noreferrer" className="underline">
                  Open preview
                </a>
              )}{" "}
              <Link href="/tracker" className="underline">
                See in Outreach
              </Link>
            </Notice>
          </div>
        )}
        {send.kind === "error" && (
          <div className="border-t border-line px-4 py-2.5">
            <Notice tone="bad">{send.message}</Notice>
          </div>
        )}
      </Card>

      <Card className="self-start">
        <CardHeader title="Facts this draft uses" meta="The writer may only use these. Founder and company facts link to their source." />
        <ul className="divide-y divide-line">
          {facts.map((f) => (
            <li key={f.key} className="px-4 py-2">
              <div className="mb-0.5 flex items-center gap-2">
                <Chip tone={f.side === "you" ? "neutral" : "accent"}>{SIDE_LABELS[f.side]}</Chip>
                {f.source && <SourceLink href={f.source} />}
              </div>
              <div className="text-[13px]">{f.text}</div>
            </li>
          ))}
          {facts.length === 0 && <li className="px-4 py-6 text-center text-muted">Write a draft to see its facts.</li>}
        </ul>
      </Card>
    </div>
  );
}

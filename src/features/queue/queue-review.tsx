"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BriefcaseBusiness, Check, ExternalLink, GraduationCap, Briefcase, SkipForward, Trash2, TriangleAlert } from "lucide-react";
import { Button, ButtonLink, Chip, Empty, Fit, Monogram, Notice } from "@/components/ui";
import { unbackedOffers, unsupportedTerms } from "@/modules/email-generator/grounding";
import { MAX_WORDS, wordCount } from "@/modules/email-generator/template";
import type { QueueItem } from "@/modules/queue";
import { ReasonChips } from "@/features/discover/reason-chips";
import { SendControls, type SendResult } from "@/features/outreach/send-controls";

type Outcome = "sent" | "skipped" | "discarded";

/**
 * Review drafts one after another, like an inbox. Each draft is editable in
 * place and sends from your Gmail after a confirmation. Keys: J / K to move,
 * S to skip, Shift + Delete to discard.
 */
export function QueueReview({ items: initial, sender, canConnect, userAllowed }: { items: QueueItem[]; sender: string | null; canConnect: boolean; userAllowed: string }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [index, setIndex] = useState(0);
  const [outcome, setOutcome] = useState<Record<string, Outcome>>({});
  const [sent, setSent] = useState<Record<string, SendResult>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [recipients, setRecipients] = useState<Record<string, string>>(() => Object.fromEntries(initial.map((x) => [x.id, x.suggestedTo])));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = useRef<Set<string>>(new Set());

  const current = items[index] ?? null;
  const done = Object.keys(outcome).length;

  const patch = (id: string, p: Partial<QueueItem>) => {
    dirty.current.add(id);
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x)));
  };

  const payload = (it: QueueItem) => ({
    personId: it.personId,
    subject: it.subject,
    body: it.body,
    tone: it.tone,
    kind: "outreach" as const,
    provider: it.provider,
    factsUsed: it.factsUsed,
  });

  const save = useCallback(async (it: QueueItem) => {
    if (!dirty.current.has(it.id)) return;
    dirty.current.delete(it.id);
    await fetch("/api/outreach", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload(it)) });
  }, []);

  const go = useCallback(
    (to: number) => {
      if (current) void save(current);
      setError(null);
      setIndex(Math.max(0, Math.min(items.length - 1, to)));
    },
    [current, items.length, save],
  );

  const nextOpen = useCallback(
    (marks: Record<string, Outcome>) => {
      const after = items.findIndex((x, i) => i > index && !marks[x.id]);
      const any = after >= 0 ? after : items.findIndex((x) => !marks[x.id]);
      if (any >= 0) setIndex(any);
    },
    [items, index],
  );

  const mark = useCallback(
    (id: string, o: Outcome) => {
      const marks = { ...outcome, [id]: o };
      setOutcome(marks);
      nextOpen(marks);
    },
    [outcome, nextOpen],
  );

  const onSent = useCallback(
    (r: SendResult) => {
      if (!current) return;
      setError(null);
      if (r.mode === "test") return setNotice(`Test sent to you at ${r.recipient}.`);
      setNotice(null);
      dirty.current.delete(current.id);
      setSent((s) => ({ ...s, [current.id]: r }));
      mark(current.id, "sent");
    },
    [current, mark],
  );

  const discard = useCallback(async () => {
    if (!current || busy) return;
    setBusy(true);
    await fetch(`/api/outreach/${current.id}`, { method: "DELETE" });
    setBusy(false);
    mark(current.id, "discarded");
  }, [current, busy, mark]);

  const skip = useCallback(() => {
    if (!current) return;
    void save(current);
    mark(current.id, "skipped");
  }, [current, mark, save]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT");
      if (typing) return;
      if (e.key === "j" || e.key === "ArrowDown") go(index + 1);
      else if (e.key === "k" || e.key === "ArrowUp") go(index - 1);
      else if (e.key === "s") skip();
      else if (e.key === "Delete" && e.shiftKey) void discard();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index, skip, discard]);

  const corpus = useMemo(() => (current ? `${current.factsUsed.map((f) => f.text).join(" ")} ${current.personName} ${current.companyName} ${userAllowed}` : ""), [current, userAllowed]);
  const flagged = useMemo(
    () => (current ? [...unsupportedTerms(`${current.subject} ${current.body}`, corpus), ...unbackedOffers(current.body, userAllowed).map((o) => `“${o.slice(0, 50)}…”`)] : []),
    [current, corpus, userAllowed],
  );

  if (items.length === 0) {
    return (
      <Empty title="Nothing to review" icon={<Check size={28} />}>
        Pick founders on the People screen and choose <b>Draft emails</b>. Their drafts line up here so you can read and send them one after another.
        <div className="mt-4">
          <ButtonLink href="/discover" variant="primary">Go to People</ButtonLink>
        </div>
      </Empty>
    );
  }

  const allDone = done === items.length;
  const words = current ? wordCount(current.body) : 0;
  const state = current ? outcome[current.id] : undefined;

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)_300px] 2xl:grid-cols-[260px_minmax(0,1fr)_340px]">
      {/* Queue */}
      <aside className="hidden min-h-0 flex-col border-r border-line bg-panel lg:flex" aria-label="Drafts">
        <div className="border-b border-line px-4 py-3">
          <div className="flex items-baseline justify-between">
            <span className="text-[13px] font-medium">{done} of {items.length} reviewed</span>
            <span className="font-mono text-[11px] text-faint">{Object.values(outcome).filter((o) => o === "sent").length} sent</span>
          </div>
          <div className="mt-2 flex h-1 overflow-hidden rounded-full bg-raised">
            {items.map((x) => (
              <span
                key={x.id}
                className={`h-full flex-1 border-r border-panel last:border-0 ${outcome[x.id] === "sent" ? "bg-accent" : outcome[x.id] ? "bg-line-strong" : ""}`}
              />
            ))}
          </div>
        </div>
        <ol className="min-h-0 flex-1 overflow-y-auto py-1">
          {items.map((x, i) => {
            const o = outcome[x.id];
            return (
              <li key={x.id}>
                <button
                  onClick={() => go(i)}
                  className={`flex w-full items-center gap-2.5 px-4 py-2 text-left ${i === index ? "bg-card shadow-[inset_2px_0_0_var(--color-accent)]" : "hover:bg-raised"} ${o ? "opacity-55" : ""}`}
                >
                  <Monogram name={x.personName} size={28} rounded="rounded-full" />
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-[13px] ${o === "discarded" ? "line-through" : ""}`}>{x.personName}</span>
                    <span className="block truncate text-[11px] text-muted">{x.companyName}</span>
                  </span>
                  {o === "sent" && <Check size={14} className="text-accent" />}
                  {o === "skipped" && <SkipForward size={13} className="text-faint" />}
                </button>
              </li>
            );
          })}
        </ol>
        <div className="border-t border-line px-4 py-3 text-[11px] leading-relaxed text-faint">
          <kbd>J</kbd> <kbd>K</kbd> move · <kbd>S</kbd> skip · <kbd>Shift</kbd>+<kbd>Del</kbd> discard
        </div>
      </aside>

      {/* Email */}
      <section className="min-h-0 overflow-y-auto bg-page px-4 py-6 md:px-6">
        {allDone && (
          <div className="mx-auto mb-4 max-w-2xl">
            <Notice tone="good">
              All {items.length} reviewed. Sent emails now sit in <Link href="/tracker" className="font-medium underline">Outreach</Link> with a follow-up date.
              <button className="ml-2 underline" onClick={() => router.refresh()}>Reload the queue</button>
            </Notice>
          </div>
        )}
        {current && (
          <div className="mx-auto max-w-2xl">
            <div className="mb-3 flex items-center justify-between text-xs text-muted">
              <span>Draft {index + 1} of {items.length}</span>
              <span className="flex gap-1">
                <Button variant="ghost" className="px-2" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous"><ArrowLeft size={14} /></Button>
                <Button variant="ghost" className="px-2" onClick={() => go(index + 1)} disabled={index === items.length - 1} aria-label="Next"><ArrowRight size={14} /></Button>
              </span>
            </div>

            <div className="overflow-hidden rounded-lg border border-line bg-card shadow-pop">
              <div className="grid gap-px border-b border-line text-[13px]">
                <div className="flex items-center gap-3 px-5 py-2.5">
                  <span className="w-14 text-muted">To</span>
                  <span className="font-medium">{current.personName}</span>
                  <span className="text-muted">· {current.personRole}, {current.companyName}</span>
                </div>
                <div className="flex items-center gap-3 border-t border-line px-5 py-1.5">
                  <span className="w-14 text-muted">Email</span>
                  <input
                    value={recipients[current.id] ?? ""}
                    disabled={!!state}
                    onChange={(e) => setRecipients((r) => ({ ...r, [current.id]: e.target.value }))}
                    placeholder="founder@company.com"
                    aria-label="Recipient email"
                    className="min-w-0 flex-1 bg-transparent py-1 font-mono text-xs focus:outline-none disabled:text-muted"
                  />
                </div>
                <div className="flex items-center gap-3 border-t border-line px-5 py-1.5">
                  <span className="w-14 text-muted">Subject</span>
                  <input
                    value={current.subject}
                    disabled={!!state}
                    onChange={(e) => patch(current.id, { subject: e.target.value })}
                    onBlur={() => save(current)}
                    className="min-w-0 flex-1 bg-transparent py-1 font-medium focus:outline-none disabled:text-muted"
                  />
                </div>
              </div>
              <textarea
                value={current.body}
                disabled={!!state}
                onChange={(e) => patch(current.id, { body: e.target.value })}
                onBlur={() => save(current)}
                rows={14}
                className="block w-full resize-none bg-card px-5 py-4 text-[14px] leading-[1.7] focus:outline-none disabled:text-muted"
              />
              <div className="flex flex-wrap items-center gap-3 border-t border-line bg-panel px-5 py-2.5 text-xs">
                <span className={words > MAX_WORDS ? "text-warn" : "text-muted"}>{words} words</span>
                {flagged.length > 0 ? (
                  <span className="flex items-center gap-1 text-warn">
                    <TriangleAlert size={13} /> Not backed by your profile: {flagged.slice(0, 4).join(", ")}
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-good"><Check size={13} /> Everything is backed by your profile</span>
                )}
                <Link href={`/compose/${current.personId}`} className="ml-auto text-muted underline decoration-line-strong underline-offset-2 hover:text-ink">
                  Change tone
                </Link>
              </div>
            </div>

            {error && <div className="mt-3"><Notice tone="bad">{error}</Notice></div>}
            {notice && <div className="mt-3"><Notice tone="good">{notice}</Notice></div>}

            <div className="mt-4 flex items-center gap-2">
              {state === "sent" ? (
                <div className="flex items-center gap-3 text-[13px]">
                  <Chip tone="accent"><Check size={12} /> Sent to {sent[current.id]?.recipient}</Chip>
                  {sent[current.id]?.threadUrl && (
                    <a href={sent[current.id]!.threadUrl!} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-muted underline hover:text-ink">
                      Open in Gmail <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              ) : state ? (
                <Chip tone="neutral">{state === "skipped" ? "Skipped, still a draft" : "Discarded"}</Chip>
              ) : (
                <>
                  <SendControls
                    sender={sender}
                    canConnect={canConnect}
                    to={recipients[current.id] ?? ""}
                    subject={current.subject}
                    body={current.body}
                    payload={() => payload(current)}
                    disabled={busy}
                    onSent={onSent}
                    onError={setError}
                  />
                  <Button onClick={skip} disabled={busy}>
                    <SkipForward size={14} /> Skip
                  </Button>
                  <Button variant="ghost" onClick={discard} disabled={busy} className="ml-auto">
                    <Trash2 size={14} /> Discard
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Person */}
      {current && <PersonPanel item={current} />}
    </div>
  );
}

function PersonPanel({ item }: { item: QueueItem }) {
  return (
    <aside className="hidden min-h-0 overflow-y-auto border-l border-line bg-card lg:block">
      <div className="border-b border-line p-5">
        <div className="flex items-center gap-3">
          <Monogram name={item.personName} size={44} rounded="rounded-full" />
          <div className="min-w-0">
            <Link href={`/people/${item.personId}`} className="block truncate text-[15px] font-semibold hover:underline">{item.personName}</Link>
            <div className="truncate text-xs text-muted">{item.personRole}, {item.companyName}</div>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <ReasonChips reasons={item.reasons} limit={2} />
          <Fit value={item.score} />
        </div>
      </div>

      <div className="border-b border-line p-5">
        <h3 className="mb-2 text-xs font-medium text-muted">Why you two</h3>
        <ul className="grid gap-2">
          {item.reasons.slice(0, 4).map((r) => (
            <li key={r.kind} className="text-xs leading-relaxed text-ink">{r.detail}</li>
          ))}
          {item.reasons.length === 0 && <li className="text-xs text-muted">No shared facts found.</li>}
        </ul>
      </div>

      <div className="border-b border-line p-5 text-xs">
        <h3 className="mb-2 font-medium text-muted">Background</h3>
        <p className="flex gap-2"><GraduationCap size={14} className="mt-px shrink-0 text-faint" />{item.education.length ? item.education.join(", ") : <span className="text-faint">College not found in public sources</span>}</p>
        <p className="mt-1.5 flex gap-2"><Briefcase size={14} className="mt-px shrink-0 text-faint" />{item.priorCompanies.length ? item.priorCompanies.join(", ") : <span className="text-faint">Past employers not found</span>}</p>
      </div>

      <div className="border-b border-line p-5 text-xs">
        <h3 className="mb-2 font-medium text-muted">{item.companyName}</h3>
        <p className="leading-relaxed">{item.product}</p>
        <p className="mt-1.5 text-muted"><span className="font-mono">{item.raise}</span> {item.stageRaw} · {item.roundDate}{item.city ? ` · ${item.city}` : ""}</p>
      </div>

      <div className="p-5 text-xs">
        <h3 className="mb-2 flex items-center gap-1.5 font-medium text-muted"><BriefcaseBusiness size={13} /> Open roles</h3>
        {item.openRoles.length ? (
          <ul className="grid gap-1">
            {item.openRoles.map((r) => (
              <li key={r.title}>
                <a href={r.url} target="_blank" rel="noreferrer" className="hover:text-accent hover:underline">{r.title}</a>
              </li>
            ))}
          </ul>
        ) : item.careersUrl ? (
          <a href={item.careersUrl} target="_blank" rel="noreferrer" className="text-muted underline">Careers page (roles not readable)</a>
        ) : (
          <span className="text-faint">No careers page found</span>
        )}
      </div>
    </aside>
  );
}

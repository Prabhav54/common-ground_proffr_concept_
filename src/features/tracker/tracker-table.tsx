"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarClock, ExternalLink, Inbox, PenLine, Trash2 } from "lucide-react";
import { Chip, Empty, Monogram, Select, type Tone } from "@/components/ui";
import type { OutreachListItem } from "@/modules/outreach/tracker";
import { OUTREACH_STATUSES, STATUS_LABELS, type OutreachStatus } from "@/types/outreach";

const STYLE: Record<OutreachStatus, { tone: Tone; bar: string }> = {
  draft: { tone: "neutral", bar: "bg-muted" },
  sent: { tone: "accent", bar: "bg-accent" },
  test_sent: { tone: "neutral", bar: "bg-faint" },
  follow_up_due: { tone: "warn", bar: "bg-warn" },
  replied: { tone: "good", bar: "bg-good" },
  archived: { tone: "neutral", bar: "bg-faint" },
};

/** Statuses a person can set by hand. "Sent" and "follow-up due" come from real sends and dates. */
const SETTABLE = OUTREACH_STATUSES.filter((s) => s !== "follow_up_due" && s !== "test_sent");

function fmt(iso: string | null) {
  if (!iso) return "not yet";
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

export function TrackerTable({ items }: { items: OutreachListItem[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<OutreachStatus | "">("");
  const [error, setError] = useState<string | null>(null);

  async function patch(id: string, body: Record<string, unknown>) {
    setError(null);
    const res = await fetch(`/api/outreach/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) setError((await res.json()).error);
    router.refresh();
  }

  async function remove(id: string) {
    await fetch(`/api/outreach/${id}`, { method: "DELETE" });
    router.refresh();
  }

  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line-strong bg-card">
        <Empty title="Nothing here yet" icon={<Inbox size={28} />}>
          Draft an email from <Link href="/discover" className="text-accent underline">People</Link>. It shows up here once saved or test-sent.
        </Empty>
      </div>
    );
  }

  const counts = Object.fromEntries(OUTREACH_STATUSES.map((s) => [s, items.filter((i) => i.status === s).length])) as Record<OutreachStatus, number>;
  const shown = filter ? items.filter((i) => i.status === filter) : items;

  return (
    <div className="grid gap-4">
      {/* Pipeline: one segment per status, sized by count. Click to filter. */}
      <section className="rounded-lg border border-line bg-card p-4">
        <div className="flex h-2.5 overflow-hidden rounded-full bg-line">
          {OUTREACH_STATUSES.filter((s) => counts[s]).map((s) => (
            <div key={s} className={STYLE[s].bar} style={{ width: `${(counts[s] / items.length) * 100}%` }} title={`${STATUS_LABELS[s]}: ${counts[s]}`} />
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <button
            onClick={() => setFilter("")}
            className={`rounded-md border px-3 py-2 text-left transition-colors ${filter === "" ? "border-line-strong bg-raised" : "border-transparent hover:bg-panel"}`}
          >
            <div className="text-2xl font-semibold tabular-nums">{items.length}</div>
            <div className="text-xs text-muted">All</div>
          </button>
          {OUTREACH_STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`rounded-md border px-3 py-2 text-left transition-colors ${filter === s ? "border-line-strong bg-raised" : "border-transparent hover:bg-panel"}`}
            >
              <div className={`text-2xl font-semibold tabular-nums ${counts[s] ? "" : "text-faint"}`}>{counts[s]}</div>
              <div className="flex items-center gap-1.5 text-xs text-muted">
                <span className={`h-1.5 w-1.5 rounded-full ${STYLE[s].bar}`} />
                {STATUS_LABELS[s]}
              </div>
            </button>
          ))}
        </div>
      </section>

      {error && <div className="text-xs text-bad">{error}</div>}

      <section className="overflow-hidden rounded-lg border border-line bg-card">
        {shown.length === 0 && <Empty title={`Nothing marked ${filter ? STATUS_LABELS[filter].toLowerCase() : ""}`} />}
        <ul className="divide-y divide-line">
          {shown.map((i) => (
            <li key={i.id} className="grid gap-3 px-4 py-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_auto]">
              <div className="flex min-w-0 items-start gap-3">
                <Monogram name={i.companyName} size={36} />
                <div className="min-w-0">
                  <Link href={`/people/${i.personId}`} className="block truncate font-medium hover:text-accent">{i.personName}</Link>
                  <div className="truncate text-xs text-muted">{i.companyName}</div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <Chip tone={STYLE[i.status].tone}>{STATUS_LABELS[i.status]}</Chip>
                    <Select
                      aria-label="Change status"
                      className="py-0.5 text-xs"
                      value=""
                      onChange={(e) => e.target.value && patch(i.id, { status: e.target.value })}
                    >
                      <option value="">Mark as…</option>
                      {SETTABLE.filter((s) => s !== i.status).map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                    </Select>
                  </div>
                </div>
              </div>

              <div className="min-w-0">
                <Link href={`/compose/${i.personId}`} className="group flex items-start gap-1.5 hover:text-accent">
                  <PenLine size={13} className="mt-1 shrink-0 text-faint group-hover:text-accent" />
                  <span className="line-clamp-2 text-[13px]">{i.subject}</span>
                </Link>
                <input
                  defaultValue={i.notes}
                  placeholder="Add a note…"
                  className="mt-2 w-full rounded-md border border-transparent bg-transparent px-1.5 py-1 text-xs text-muted placeholder:text-faint hover:border-line focus:border-accent focus:text-ink focus:outline-none"
                  onBlur={(e) => e.target.value !== i.notes && patch(i.id, { notes: e.target.value })}
                  aria-label="Notes"
                />
              </div>

              <div className="flex items-start gap-4 text-xs">
                <div>
                  <div className="text-faint">Sent</div>
                  <div className="mt-0.5 font-mono">{fmt(i.sentAt)}</div>
                  {i.recipient && <div className="mt-0.5 max-w-40 truncate font-mono text-muted" title={i.recipient}>{i.recipient}</div>}
                  {i.threadUrl && (
                    <a href={i.threadUrl} target="_blank" rel="noreferrer" className="mt-0.5 inline-flex items-center gap-0.5 text-muted underline hover:text-accent">
                      Open in Gmail <ExternalLink size={10} />
                    </a>
                  )}
                </div>
                <label>
                  <div className="flex items-center gap-1 text-faint"><CalendarClock size={11} /> Follow up</div>
                  <input
                    type="date"
                    defaultValue={i.followUpOn ?? ""}
                    onBlur={(e) => e.target.value !== (i.followUpOn ?? "") && patch(i.id, { followUpOn: e.target.value || null })}
                    className={`mt-0.5 rounded-md border bg-panel px-1.5 py-0.5 font-mono text-xs ${i.status === "follow_up_due" ? "border-warn/50 text-warn" : "border-line-strong"}`}
                    aria-label="Follow-up date"
                  />
                </label>
                <button onClick={() => remove(i.id)} className="mt-1 text-faint hover:text-bad" aria-label="Delete">
                  <Trash2 size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

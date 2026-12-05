"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card, Chip, Empty, Input, Select } from "@/components/ui";
import type { OutreachListItem } from "@/modules/outreach/tracker";
import { OUTREACH_STATUSES, STATUS_LABELS, type OutreachStatus } from "@/types/outreach";

const TONE: Record<OutreachStatus, "neutral" | "accent" | "warn" | "good"> = {
  draft: "neutral",
  test_sent: "accent",
  replied: "good",
  follow_up_due: "warn",
  archived: "neutral",
};

/** Statuses a person can set by hand; "follow-up due" is derived from the date. */
const SETTABLE = OUTREACH_STATUSES.filter((s) => s !== "follow_up_due");

function fmt(iso: string | null) {
  if (!iso) return "—";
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

  const counts = Object.fromEntries(OUTREACH_STATUSES.map((s) => [s, items.filter((i) => i.status === s).length]));
  const shown = filter ? items.filter((i) => i.status === filter) : items;

  if (items.length === 0) {
    return (
      <Card>
        <Empty title="Nothing here yet">
          Draft an email from <Link href="/discover" className="text-accent underline">People</Link>; it shows up here once saved or test-sent.
        </Empty>
      </Card>
    );
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-1 border-b border-line px-3 py-2">
        <button onClick={() => setFilter("")} className={`rounded-md px-2.5 py-1 text-xs ${filter === "" ? "bg-accent-soft text-accent" : "hover:bg-page"}`}>
          All <span className="font-mono">{items.length}</span>
        </button>
        {OUTREACH_STATUSES.map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={`rounded-md px-2.5 py-1 text-xs ${filter === s ? "bg-accent-soft text-accent" : "hover:bg-page"}`}>
            {STATUS_LABELS[s]} <span className="font-mono">{counts[s]}</span>
          </button>
        ))}
        {error && <span className="ml-auto text-xs text-bad">{error}</span>}
      </div>
      <table className="w-full text-left">
        <thead className="border-b border-line text-xs text-muted">
          <tr>
            <th className="px-3 py-2 font-normal">Person</th>
            <th className="py-2 font-normal">Subject</th>
            <th className="py-2 font-normal">Status</th>
            <th className="py-2 font-normal">Test sent</th>
            <th className="py-2 font-normal">Follow up</th>
            <th className="py-2 font-normal">Notes</th>
            <th className="py-2 pr-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {shown.map((i) => (
            <tr key={i.id} className="align-top">
              <td className="px-3 py-2.5">
                <Link href={`/people/${i.personId}`} className="font-medium hover:text-accent">{i.personName}</Link>
                <div className="text-xs text-muted">{i.companyName}</div>
              </td>
              <td className="max-w-64 py-2.5 pr-3">
                <Link href={`/compose/${i.personId}`} className="line-clamp-2 hover:text-accent">{i.subject}</Link>
                {i.previewUrl && (
                  <a href={i.previewUrl} target="_blank" rel="noreferrer" className="text-xs text-muted underline">test preview</a>
                )}
              </td>
              <td className="py-2.5 pr-3">
                <div className="flex flex-col items-start gap-1">
                  <Chip tone={TONE[i.status]}>{STATUS_LABELS[i.status]}</Chip>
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
              </td>
              <td className="py-2.5 pr-3 font-mono text-xs">{fmt(i.sentAt)}</td>
              <td className="py-2.5 pr-3">
                <input
                  type="date"
                  defaultValue={i.followUpOn ?? ""}
                  onBlur={(e) => e.target.value !== (i.followUpOn ?? "") && patch(i.id, { followUpOn: e.target.value || null })}
                  className="rounded-md border border-line bg-card px-1.5 py-0.5 font-mono text-xs"
                  aria-label="Follow-up date"
                />
              </td>
              <td className="py-2.5 pr-3">
                <Input
                  defaultValue={i.notes}
                  placeholder="Add a note"
                  className="w-48 py-1 text-xs"
                  onBlur={(e) => e.target.value !== i.notes && patch(i.id, { notes: e.target.value })}
                />
              </td>
              <td className="py-2.5 pr-3 text-right">
                <button onClick={() => remove(i.id)} className="text-xs text-faint hover:text-bad">Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

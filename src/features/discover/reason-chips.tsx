import { Chip } from "@/components/ui";
import type { MatchReason, ReasonKind } from "@/modules/matching";

const PERSONAL: ReasonKind[] = ["school", "school_network", "company"];

/** Personal ties get the accent; fit signals stay neutral so the strong ones stand out. */
export function ReasonChips({ reasons, limit = 3 }: { reasons: MatchReason[]; limit?: number }) {
  if (reasons.length === 0) return <span className="text-xs text-faint">No overlap found</span>;
  const shown = reasons.slice(0, limit);
  const rest = reasons.length - shown.length;
  return (
    <div className="flex flex-wrap gap-1">
      {shown.map((r) => (
        <Chip key={r.kind} tone={PERSONAL.includes(r.kind) ? "accent" : "neutral"} title={`${r.detail} (+${r.points})`}>
          {r.label}
        </Chip>
      ))}
      {rest > 0 && <span className="self-center text-xs text-muted">+{rest}</span>}
    </div>
  );
}

export function ReasonList({ reasons }: { reasons: MatchReason[] }) {
  if (reasons.length === 0) {
    return <p className="text-[13px] text-muted">Nothing in your profile overlaps with this person yet. The score is 0 rather than a guess.</p>;
  }
  return (
    <ul className="divide-y divide-line">
      {reasons.map((r) => (
        <li key={r.kind} className="flex items-start gap-3 py-2">
          <span className="w-8 shrink-0 text-right font-mono text-[13px] text-accent">+{r.points}</span>
          <div className="min-w-0">
            <div className="text-[13px] font-medium">{r.label}</div>
            <div className="text-xs text-muted">{r.detail}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}

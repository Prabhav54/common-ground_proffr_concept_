import { GraduationCap, Briefcase, Hammer, Target, Tag, Layers, MapPin, Type } from "lucide-react";
import { Chip, type Tone } from "@/components/ui";
import type { MatchReason, ReasonKind } from "@/modules/matching";

/** Colour carries meaning: violet school, sky employer, green your work in their space, orange is kept for actions. */
export const REASON_STYLE: Record<ReasonKind, { tone: Tone; icon: React.ReactNode; bar: string }> = {
  school: { tone: "violet", icon: <GraduationCap size={12} />, bar: "bg-violet" },
  school_network: { tone: "violet", icon: <GraduationCap size={12} />, bar: "bg-violet" },
  company: { tone: "sky", icon: <Briefcase size={12} />, bar: "bg-sky" },
  domain_work: { tone: "good", icon: <Hammer size={12} />, bar: "bg-good" },
  role_fit: { tone: "neutral", icon: <Target size={12} />, bar: "bg-ink" },
  sector: { tone: "neutral", icon: <Tag size={12} />, bar: "bg-muted" },
  stage: { tone: "neutral", icon: <Layers size={12} />, bar: "bg-muted" },
  city: { tone: "neutral", icon: <MapPin size={12} />, bar: "bg-muted" },
  text: { tone: "neutral", icon: <Type size={12} />, bar: "bg-faint" },
};

export function ReasonChips({ reasons, limit = 2 }: { reasons: MatchReason[]; limit?: number }) {
  if (reasons.length === 0) return <span className="text-xs text-faint">No overlap</span>;
  const shown = reasons.slice(0, limit);
  const rest = reasons.length - shown.length;
  return (
    <div className="flex flex-wrap items-center gap-1">
      {shown.map((r) => (
        <Chip key={r.kind} tone={REASON_STYLE[r.kind].tone} title={`${r.detail} (+${r.points})`}>
          {REASON_STYLE[r.kind].icon}
          <span className="max-w-36 truncate">{r.label}</span>
        </Chip>
      ))}
      {rest > 0 && <span className="text-xs text-faint">+{rest}</span>}
    </div>
  );
}

/** Each reason as a bar sized by its points, so the biggest tie is obvious at a glance. */
export function ReasonList({ reasons }: { reasons: MatchReason[] }) {
  if (reasons.length === 0) {
    return <p className="text-[13px] text-muted">Nothing in your profile overlaps with this person yet. The score stays at 0 rather than a guess.</p>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {reasons.map((r) => (
        <li key={r.kind}>
          <div className="flex items-center justify-between gap-3">
            <Chip tone={REASON_STYLE[r.kind].tone}>
              {REASON_STYLE[r.kind].icon}
              {r.label}
            </Chip>
            <span className="font-mono text-xs text-muted">+{r.points}</span>
          </div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-line">
            <div className={`h-full ${REASON_STYLE[r.kind].bar}`} style={{ width: `${(r.points / 25) * 100}%` }} />
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">{r.detail}</p>
        </li>
      ))}
    </ul>
  );
}

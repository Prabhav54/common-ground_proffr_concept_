import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const BUTTON: Record<Variant, string> = {
  // The orange pill is the one loud button per screen.
  primary: "rounded-full bg-accent font-semibold text-accent-ink border-accent hover:bg-[#ff8240]",
  secondary: "rounded-md bg-raised text-ink border-line-strong hover:bg-hover",
  ghost: "rounded-md bg-transparent text-muted border-transparent hover:text-ink hover:bg-raised",
  danger: "rounded-md bg-raised text-bad border-line-strong hover:bg-bad-soft",
};

const BASE_BUTTON =
  "inline-flex items-center justify-center gap-1.5 border px-3 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-40";

export function Button({ variant = "secondary", className = "", ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={`${BASE_BUTTON} ${BUTTON[variant]} ${className}`} {...props} />;
}

export function ButtonLink({ variant = "secondary", className = "", ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={`${BASE_BUTTON} ${BUTTON[variant]} ${className}`} {...props} />;
}

/** The strip across the top of every screen: tabs or breadcrumbs on the left, actions on the right. */
export function TopBar({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="sticky top-0 z-20 flex h-12 items-center justify-between gap-4 border-b border-line bg-page/95 px-5 backdrop-blur">
      <div className="flex min-w-0 items-center gap-1">{children}</div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

export function TabPill({
  active,
  count,
  icon,
  children,
  ...props
}: ComponentProps<"button"> & { active?: boolean; count?: number; icon?: ReactNode }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] transition-colors ${
        active ? "bg-raised text-ink ring-1 ring-line-strong" : "text-muted hover:text-ink"
      }`}
      {...props}
    >
      {icon}
      {children}
      {count !== undefined && (
        <span className={`rounded-full px-1.5 font-mono text-[11px] ${active ? "bg-hover text-ink" : "bg-raised text-muted"}`}>{count}</span>
      )}
    </button>
  );
}

export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className="flex min-w-0 items-center gap-1.5 text-[13px]">
      {items.map((item, i) => (
        <span key={item.label} className="flex min-w-0 items-center gap-1.5">
          {i > 0 && <span className="text-faint">/</span>}
          {item.href ? (
            <Link href={item.href} className="truncate text-muted hover:text-ink">{item.label}</Link>
          ) : (
            <span className="truncate text-ink">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export type Tone = "neutral" | "accent" | "warn" | "bad" | "good" | "violet" | "sky";
const TONE_CLASS: Record<Tone, string> = {
  neutral: "border-line-strong bg-raised text-muted",
  accent: "border-accent/30 bg-accent-soft text-accent",
  warn: "border-warn/30 bg-warn-soft text-warn",
  bad: "border-bad/30 bg-bad-soft text-bad",
  good: "border-good/30 bg-good-soft text-good",
  violet: "border-violet/30 bg-violet-soft text-violet",
  sky: "border-sky/30 bg-sky-soft text-sky",
};

export function Chip({ tone = "neutral", mono = false, className = "", ...props }: ComponentProps<"span"> & { tone?: Tone; mono?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-px text-xs ${mono ? "font-mono" : ""} ${TONE_CLASS[tone]} ${className}`}
      {...props}
    />
  );
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="text-xs text-faint">{hint}</span>}
    </label>
  );
}

const INPUT =
  "rounded-md border border-line-strong bg-panel px-2.5 py-1.5 text-[13px] text-ink placeholder:text-faint focus:border-accent focus:outline-none";

export function Input({ className = "", ...props }: ComponentProps<"input">) {
  return <input className={`${INPUT} ${className}`} {...props} />;
}

export function Textarea({ className = "", ...props }: ComponentProps<"textarea">) {
  return <textarea className={`${INPUT} leading-relaxed ${className}`} {...props} />;
}

export function Select({ className = "", ...props }: ComponentProps<"select">) {
  return <select className={`${INPUT} pr-7 ${className}`} {...props} />;
}

/** Score as a ring: the number is what people read, the arc is for scanning a long list. */
export function ScoreRing({ value, size = 34 }: { value: number; size?: number }) {
  const r = (size - 4) / 2;
  const c = 2 * Math.PI * r;
  const color = value >= 40 ? "var(--color-accent)" : value >= 20 ? "var(--color-sky)" : value > 0 ? "var(--color-muted)" : "var(--color-faint)";
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line-strong)" strokeWidth="2.5" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} />
      </svg>
      <span className="absolute font-mono text-[11px] tabular-nums">{value}</span>
    </span>
  );
}

function hueOf(text: string): number {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

/** A coloured initials tile. Same name, same colour, so a company is recognisable across screens. */
export function Monogram({ name, size = 32, rounded = "rounded-md", className = "" }: { name: string; size?: number; rounded?: string; className?: string }) {
  const initials = name
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  const hue = hueOf(name);
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center font-semibold ${rounded} ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.38),
        background: `hsl(${hue} 45% 18%)`,
        color: `hsl(${hue} 85% 78%)`,
        boxShadow: `inset 0 0 0 1px hsl(${hue} 50% 30%)`,
      }}
    >
      {initials || "?"}
    </span>
  );
}

export function hueFor(name: string) {
  return hueOf(name);
}

/** Notion-style property rows: icon + label on the left, value on the right. */
export function Property({ icon, label, children }: { icon?: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[150px_1fr] items-start gap-3 py-1.5 text-[13px]">
      <div className="flex items-center gap-2 text-muted">
        <span className="text-faint">{icon}</span>
        {label}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function Notice({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <div className={`rounded-md border px-3 py-2 text-[13px] ${TONE_CLASS[tone]}`}>{children}</div>;
}

export function Empty({ title, children, icon }: { title: string; children?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {icon && <div className="mb-3 text-faint">{icon}</div>}
      <div className="font-medium">{title}</div>
      {children && <div className="mt-1 max-w-sm text-muted">{children}</div>}
    </div>
  );
}

export function SourceLink({ href }: { href: string }) {
  let host = href;
  try {
    host = new URL(href).hostname.replace(/^www\./, "");
  } catch {
    // keep the raw string
  }
  return (
    <a href={href} target="_blank" rel="noreferrer" className="font-mono text-xs text-muted underline decoration-line-strong underline-offset-2 hover:text-accent">
      {host}
    </a>
  );
}

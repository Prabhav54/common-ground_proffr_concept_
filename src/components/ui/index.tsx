import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const BUTTON: Record<Variant, string> = {
  // Orange is the one main action per screen.
  primary: "bg-accent text-accent-ink border-accent font-semibold shadow-[0_1px_0_rgb(0_0_0/0.08),inset_0_1px_0_rgb(255_255_255/0.18)] hover:bg-accent-hover",
  secondary: "bg-card text-ink border-line-strong shadow-card hover:bg-raised",
  ghost: "bg-transparent text-muted border-transparent hover:text-ink hover:bg-raised",
  danger: "bg-card text-bad border-line-strong hover:bg-bad-soft",
};

const BASE_BUTTON =
  "inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-[13px] font-medium whitespace-nowrap press disabled:cursor-not-allowed disabled:active:scale-100 disabled:opacity-45";

export function Button({ variant = "secondary", className = "", ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={`${BASE_BUTTON} ${BUTTON[variant]} ${className}`} {...props} />;
}

export function ButtonLink({ variant = "secondary", className = "", ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={`${BASE_BUTTON} ${BUTTON[variant]} ${className}`} {...props} />;
}

/** The strip across the top of every screen: breadcrumbs or tabs on the left, actions on the right. */
export function TopBar({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="sticky top-0 z-20 flex h-12 items-center justify-between gap-4 border-b border-line bg-page/90 px-4 backdrop-blur md:px-6">
      <div className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none]">{children}</div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Page heading: serif title, one line of context, actions on the right. */
export function PageTitle({ title, sub, actions }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-[40px] leading-[1.05] tracking-[-0.01em]">{title}</h1>
        {sub && <p className="mt-2 max-w-2xl text-[14px] text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}

/** White card with a hairline border. */
export function Surface({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`rounded-lg border border-line bg-card shadow-card ${className}`} {...props} />;
}

/** Underlined tab, for switching views inside one screen. */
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
      aria-pressed={active}
      className={`relative inline-flex h-12 shrink-0 items-center gap-1.5 px-2.5 text-[13px] transition-colors ${
        active ? "font-medium text-ink after:absolute after:inset-x-2 after:bottom-[-1px] after:h-[2px] after:bg-accent" : "text-muted hover:text-ink"
      }`}
      {...props}
    >
      {icon}
      {children}
      {count !== undefined && <span className={`font-mono text-[11px] ${active ? "text-ink" : "text-faint"}`}>{count}</span>}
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
            <span className="truncate font-medium text-ink">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export type Tone = "neutral" | "accent" | "warn" | "bad" | "good" | "violet" | "sky" | "teal";
const TONE_CLASS: Record<Tone, string> = {
  neutral: "border-line bg-raised text-muted",
  accent: "border-accent/25 bg-accent-soft text-accent-hover",
  warn: "border-warn/20 bg-warn-soft text-warn",
  bad: "border-bad/20 bg-bad-soft text-bad",
  good: "border-good/20 bg-good-soft text-good",
  violet: "border-violet/20 bg-violet-soft text-violet",
  sky: "border-sky/20 bg-sky-soft text-sky",
  teal: "border-teal/20 bg-teal-soft text-teal",
};

export function Chip({ tone = "neutral", mono = false, className = "", ...props }: ComponentProps<"span"> & { tone?: Tone; mono?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-px text-xs font-medium ${mono ? "font-mono" : ""} ${TONE_CLASS[tone]} ${className}`}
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
  "rounded-md border border-line-strong bg-card px-2.5 py-1.5 text-[13px] text-ink placeholder:text-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15";

export function Input({ className = "", ...props }: ComponentProps<"input">) {
  return <input className={`${INPUT} ${className}`} {...props} />;
}

export function Textarea({ className = "", ...props }: ComponentProps<"textarea">) {
  return <textarea className={`${INPUT} leading-relaxed ${className}`} {...props} />;
}

export function Select({ className = "", ...props }: ComponentProps<"select">) {
  return <select className={`${INPUT} pr-7 ${className}`} {...props} />;
}

/**
 * How strong a match is, in words and five bars. Scores add up the shared
 * facts (out of 100), and few people share everything, so the raw number
 * reads harsher than it is: the word is what to read.
 */
export function fitLevel(score: number): { bars: number; word: string } {
  if (score >= 45) return { bars: 5, word: "Strong" };
  if (score >= 32) return { bars: 4, word: "Good" };
  if (score >= 20) return { bars: 3, word: "Fair" };
  if (score > 0) return { bars: score >= 10 ? 2 : 1, word: "Light" };
  return { bars: 0, word: "None" };
}

export function Fit({ value, showWord = true, className = "" }: { value: number; showWord?: boolean; className?: string }) {
  const { bars, word } = fitLevel(value);
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} title={`${value} of 100 points from shared facts`}>
      <span className="flex items-end gap-[2px]" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className={`w-[3px] rounded-[1px] ${i < bars ? (bars >= 4 ? "bg-accent" : "bg-ink") : "bg-line-strong"}`} style={{ height: 6 + i * 2 }} />
        ))}
      </span>
      {showWord && <span className={`text-xs ${bars >= 4 ? "font-medium text-accent-hover" : "text-muted"}`}>{word}</span>}
    </span>
  );
}

function hueOf(text: string): number {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

/** Initials on a soft tint. Same name, same colour, so a company or person is recognisable across screens. */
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
        fontSize: Math.round(size * 0.36),
        background: `hsl(${hue} 60% 94%)`,
        color: `hsl(${hue} 45% 32%)`,
        boxShadow: `inset 0 0 0 1px hsl(${hue} 40% 86%)`,
      }}
    >
      {initials || "?"}
    </span>
  );
}

export function hueFor(name: string) {
  return hueOf(name);
}

/** Property rows: icon + label on the left, value on the right. */
export function Property({ icon, label, children }: { icon?: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[140px_1fr] items-start gap-3 py-1.5 text-[13px]">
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
      <div className="font-display text-2xl">{title}</div>
      {children && <div className="mt-1.5 max-w-sm text-[13px] text-muted">{children}</div>}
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

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const BUTTON: Record<Variant, string> = {
  primary: "bg-accent text-white border-accent hover:bg-[#0d6560]",
  secondary: "bg-card text-ink border-line-strong hover:bg-page",
  ghost: "bg-transparent text-muted border-transparent hover:text-ink hover:bg-page",
  danger: "bg-card text-bad border-line-strong hover:bg-bad-soft",
};

const BASE_BUTTON =
  "inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-[13px] font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";

export function Button({ variant = "secondary", className = "", ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={`${BASE_BUTTON} ${BUTTON[variant]} ${className}`} {...props} />;
}

export function ButtonLink({
  variant = "secondary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={`${BASE_BUTTON} ${BUTTON[variant]} ${className}`} {...props} />;
}

export function Card({ className = "", ...props }: ComponentProps<"section">) {
  return <section className={`rounded-md border border-line bg-card ${className}`} {...props} />;
}

export function CardHeader({ title, meta, action }: { title: ReactNode; meta?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-2.5">
      <div className="min-w-0">
        <h2 className="text-[13px] font-semibold">{title}</h2>
        {meta && <div className="text-xs text-muted">{meta}</div>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-5 flex items-end justify-between gap-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-0.5 max-w-2xl text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </header>
  );
}

type Tone = "neutral" | "accent" | "warn" | "bad" | "good";
const CHIP: Record<Tone, string> = {
  neutral: "border-line bg-page text-ink",
  accent: "border-[#99f6e4] bg-accent-soft text-accent",
  warn: "border-[#fde68a] bg-warn-soft text-warn",
  bad: "border-[#fecaca] bg-bad-soft text-bad",
  good: "border-[#bbf7d0] bg-[#f0fdf4] text-good",
};

export function Chip({ tone = "neutral", mono = false, className = "", ...props }: ComponentProps<"span"> & { tone?: Tone; mono?: boolean }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-sm border px-1.5 py-px text-xs ${mono ? "font-mono" : ""} ${CHIP[tone]} ${className}`}
      {...props}
    />
  );
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

const INPUT = "rounded-md border border-line-strong bg-card px-2.5 py-1.5 text-[13px] placeholder:text-faint focus:border-accent focus:outline-none";

export function Input({ className = "", ...props }: ComponentProps<"input">) {
  return <input className={`${INPUT} ${className}`} {...props} />;
}

export function Textarea({ className = "", ...props }: ComponentProps<"textarea">) {
  return <textarea className={`${INPUT} leading-relaxed ${className}`} {...props} />;
}

export function Select({ className = "", ...props }: ComponentProps<"select">) {
  return <select className={`${INPUT} pr-7 ${className}`} {...props} />;
}

/** Score shown as a number plus a thin bar; the number is what people read. */
export function Score({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-6 text-right font-mono text-[13px] tabular-nums">{value}</span>
      <span className="h-1 w-12 overflow-hidden rounded-full bg-line">
        <span className="block h-full bg-accent" style={{ width: `${value}%` }} />
      </span>
    </div>
  );
}

export function Notice({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <div className={`rounded-md border px-3 py-2 text-[13px] ${CHIP[tone]}`}>{children}</div>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="px-6 py-12 text-center">
      <div className="font-medium">{title}</div>
      {children && <div className="mt-1 text-muted">{children}</div>}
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

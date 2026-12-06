import Link from "next/link";

/** Two overlapping circles: you, a founder, and the ground you share. */
export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden>
      <rect width="22" height="22" rx="5" fill="var(--color-accent)" />
      <circle cx="8.6" cy="11" r="4.6" fill="none" stroke="#fff" strokeWidth="1.6" />
      <circle cx="13.4" cy="11" r="4.6" fill="none" stroke="#fff" strokeWidth="1.6" />
      <path d="M11 7.1a4.6 4.6 0 0 1 0 7.8 4.6 4.6 0 0 1 0-7.8Z" fill="#fff" />
    </svg>
  );
}

export function Wordmark({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2" aria-label="Common Ground home">
      <Mark />
      <span className="font-display text-[20px] leading-none tracking-[-0.01em]">Common Ground</span>
    </Link>
  );
}

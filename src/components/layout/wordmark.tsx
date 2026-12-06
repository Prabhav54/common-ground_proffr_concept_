import Link from "next/link";

/** Name in the display serif with a small orange mark: an open envelope flap drawn as one stroke. */
export function Wordmark({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2" aria-label="Founder Outreach home">
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
        <rect width="22" height="22" rx="5" fill="var(--color-accent)" />
        <path d="M5.5 8 11 12.2 16.5 8M5.5 8v7h11V8" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <span className="font-display text-[19px] leading-none tracking-[-0.01em]">Founder Outreach</span>
    </Link>
  );
}

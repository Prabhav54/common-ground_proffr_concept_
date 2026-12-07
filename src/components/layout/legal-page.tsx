import Link from "next/link";
import { Wordmark } from "./wordmark";

/** Shared frame for the privacy and terms pages. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-page">
      <header className="border-b border-line">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4 md:px-6">
          <Wordmark />
          <Link href="/onboarding" className="text-[13px] text-muted hover:text-ink">Open the app</Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-12 md:px-6">
        <h1 className="font-display text-[40px] leading-tight md:text-[52px]">{title}</h1>
        <p className="mt-2 text-xs text-muted">Last updated {updated}</p>
        <div className="mt-8 grid gap-6 text-[15px] leading-relaxed text-ink [&_h2]:mt-4 [&_h2]:font-display [&_h2]:text-[24px] [&_li]:ml-5 [&_li]:list-disc [&_p]:text-muted [&_li]:text-muted">
          {children}
        </div>
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-3xl gap-5 px-4 py-6 text-xs text-muted md:px-6">
          <span>© 2026 Common Ground</span>
          <Link href="/privacy" className="hover:text-ink">Privacy</Link>
          <Link href="/terms" className="hover:text-ink">Terms</Link>
            <a href="https://github.com/Prabhav54/common-ground_proffr_concept_" target="_blank" rel="noreferrer" className="hover:text-ink">Source code</a>
        </div>
      </footer>
    </div>
  );
}

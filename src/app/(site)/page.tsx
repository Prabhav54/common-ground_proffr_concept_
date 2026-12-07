import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Minus } from "lucide-react";
import { ButtonLink, Monogram } from "@/components/ui";
import { Wordmark } from "@/components/layout/wordmark";
import { getSessionId, getUserId } from "@/lib/session";
import { authConfig } from "@/lib/auth/config";
import { GoogleIcon } from "@/components/ui/google-icon";
import { getProfile } from "@/modules/profile";
import { loadDirectory, rankDirectory } from "@/modules/directory";
import { DEMO_PROFILE } from "@/modules/directory/demo-profile";
import { renderTemplate } from "@/modules/email-generator";
import { Reveal } from "@/components/motion/reveal";
import { WorkflowDemo } from "@/features/landing/workflow-demo";

export const metadata: Metadata = { title: { absolute: "Common Ground: cold emails to Indian startup founders, with a reason to reply" } };

const FAQ = [
  {
    q: "What does it do?",
    a: "You upload your resume and answer a few questions. It ranks founders of Indian startups that raised recently by what you actually share with them (college, past employer, work in their space, an open role that fits) and drafts a short email for each, built only from those facts.",
  },
  {
    q: "Does it send emails without me?",
    a: "Only when you press send. Every email is a draft you review and edit first, and it goes out from your own Gmail, so replies land in your inbox.",
  },
  {
    q: "Does an AI write the emails?",
    a: "Drafts are built from your background and the founder's, not made up. Before you send, a checker flags any name, number or offer that your profile doesn't back up.",
  },
  {
    q: "Do I need an account?",
    a: "No. You can start with your resume straight away. Signing in with Google keeps your profile across devices and lets you send from inside the app. Without it, each email opens in Gmail, ready to send.",
  },
];

const DIFF: { what: string; usual: boolean; here: string }[] = [
  { what: "Ranks people by what you share", usual: true, here: "Same college, employer, or your work in their space, each with evidence" },
  { what: "Knows if they are hiring for your role", usual: false, here: "Reads their careers page and matches open roles to the role you want" },
  { what: "Flags claims you can't back up", usual: false, here: "Every name, number and offer in a draft is checked against your profile" },
  { what: "Review many drafts quickly", usual: true, here: "A review queue: read, edit, send, next" },
];

export default async function Landing() {
  const sessionId = await getSessionId();
  const [profile, { companies }, userId] = await Promise.all([getProfile(sessionId), loadDirectory(), getUserId()]);
  // Offer Google sign-in up front when it's set up and nobody is signed in yet.
  const offerSignIn = authConfig().enabled && !userId;
  const signInHref = "/api/auth/google?next=/discover";

  // The example below always uses the made-up student, so the page reads the same for everyone.
  const ranked = await rankDirectory(DEMO_PROFILE);
  // One founder per company, so the example shows different kinds of ties.
  const seen = new Set<string>();
  const demoRows = ranked.filter((r) => r.person && r.reasons.length && !seen.has(r.company.id) && seen.add(r.company.id)).slice(0, 4);
  const top = demoRows[0];
  const draft =
    top?.person &&
    renderTemplate(
      {
        profile: DEMO_PROFILE,
        reasons: top.reasons,
        person: { name: top.person.name, role: top.person.role, sources: top.person.sources },
        company: { ...top.company },
      },
      "direct",
      "outreach",
    );

  const sectors = Object.entries(
    companies.reduce<Record<string, number>>((m, c) => ((m[c.sector] = (m[c.sector] ?? 0) + 1), m), {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7);
  const maxSector = sectors[0]?.[1] ?? 1;
  // Newest rounds first, for the ticker under the hero.
  const recent = [...companies]
    .filter((c) => c.raise && !Number.isNaN(Date.parse(`1 ${c.roundDate}`)))
    .sort((a, b) => Date.parse(`1 ${b.roundDate}`) - Date.parse(`1 ${a.roundDate}`))
    .slice(0, 24);
  const cta = profile ? { href: "/discover", label: "See your matches" } : { href: "/onboarding", label: "Upload your resume" };

  return (
    <div className="bg-page">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b border-line/70 bg-page/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 md:px-6">
          <Wordmark />
          <nav className="hidden items-center gap-7 text-[13px] text-muted md:flex">
            <a href="#how" className="hover:text-ink">How it works</a>
            <Link href="/database" className="hover:text-ink">Startups</Link>
            <a href="#faq" className="hover:text-ink">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            {offerSignIn && (
              <a href={signInHref} className="press hidden items-center gap-2 rounded-md px-3 py-1.5 text-[13px] font-medium text-ink hover:bg-raised sm:inline-flex">
                <GoogleIcon size={14} /> Sign in
              </a>
            )}
            <ButtonLink href={cta.href} variant="primary">{profile ? "Open the app" : "Get started"}</ButtonLink>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-[-140px] -z-10 h-[520px] w-[900px] animate-[drift_14s_ease-in-out_infinite] rounded-full bg-[radial-gradient(closest-side,rgb(255_102_0/0.16),transparent)] blur-2xl" />
      <div className="stagger mx-auto max-w-6xl px-4 md:px-6 pb-10 pt-20 text-center">
        <Link href="/database" className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs text-muted shadow-card hover:border-line-strong hover:text-ink">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
          Indian startups funded in 2026 · updated Dec 2026
          <ArrowRight size={12} />
        </Link>
        <h1 className="mx-auto max-w-4xl font-display text-[44px] leading-[1.04] tracking-[-0.015em] sm:text-[64px] md:text-[80px]">
          Cold emails to startup founders, <em className="underline-draw text-accent">with a reason</em> to reply.
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-[17px] leading-relaxed text-muted">
          Upload your resume. See founders of Indian startups that raised this year, ranked by what you have in common, each with a short email that only says what you can back up.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {offerSignIn ? (
            <>
              <a href={signInHref} className="press inline-flex items-center gap-2 rounded-md border border-line-strong bg-card px-5 py-2.5 text-[14px] font-semibold shadow-card hover:bg-raised">
                <GoogleIcon size={16} /> Continue with Google
              </a>
              <ButtonLink href={cta.href} variant="primary" className="px-5 py-2.5 text-[14px]">
                {profile ? cta.label : "Start without an account"} <ArrowRight size={16} />
              </ButtonLink>
            </>
          ) : (
            <>
              <ButtonLink href={cta.href} variant="primary" className="px-5 py-2.5 text-[14px]">
                {cta.label} <ArrowRight size={16} />
              </ButtonLink>
              <ButtonLink href="/database" className="px-5 py-2.5 text-[14px]">Browse startups</ButtonLink>
            </>
          )}
        </div>
        <p className="mt-4 text-xs text-faint">
          {offerSignIn ? "Free. Signing in saves your profile and lets you send from your Gmail." : "Free. Emails go out from your own Gmail."}
        </p>
      </div>
      </section>

      {/* Workflow: a 14-second loop through the product, built from real rows */}
      {top?.person && draft && (
        <section className="mx-auto max-w-6xl animate-[pop-in_.9s_.35s_var(--ease-out)_both] px-4 md:px-6">
          <WorkflowDemo
            rows={demoRows.map((r) => ({ id: r.person!.id, name: r.person!.name, role: r.person!.role, company: r.company.name, score: r.score, reasons: r.reasons }))}
            draft={{ to: top.person.name, company: top.company.name, subject: draft.subject, body: draft.body, words: draft.wordCount }}
          />
        </section>
      )}

      {/* Recent rounds ticker: real rows from the database, pauses on hover */}
      {recent.length > 0 && (
        <section className="group mt-12 overflow-hidden border-y border-line bg-panel py-3 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
          <div className="flex w-max animate-[ticker_60s_linear_infinite] gap-8 group-hover:[animation-play-state:paused]">
            {[...recent, ...recent].map((c, i) => (
              <Link key={c.id + i} href={`/database?q=${encodeURIComponent(c.name)}`} className="flex shrink-0 items-center gap-2 text-[13px] hover:text-accent" aria-hidden={i >= recent.length}>
                <Monogram name={c.name} size={20} />
                <span className="font-medium">{c.name}</span>
                <span className="font-mono text-xs text-muted">{c.raise}</span>
                <span className="text-xs text-faint">{c.stageRaw} · {c.roundDate}</span>
              </Link>
            ))}
          </div>
        </section>
      )}


      {/* How it works */}
      <Reveal>
      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 md:px-6 py-12">
        <h2 className="font-display text-[34px] leading-tight md:text-[48px]">How it works</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-4">
          {[
            { t: "Add your background", d: "Upload your resume. We pull out your college, internships, projects and skills, and you fix anything that's off." },
            { t: "See who to write to", d: "Founders ranked by a shared college, a shared employer, your work in their space and open roles that fit you." },
            { t: "Review the drafts", d: "Pick the founders you like and draft all their emails at once. Anything your profile doesn't back up gets flagged." },
            { t: "Send and follow up", d: "Send from your own Gmail. Outreach shows who you wrote to and when to follow up." },
          ].map((s, i) => (
            <li key={s.t} className="lift rounded-lg border border-line bg-card p-5 shadow-card hover:border-line-strong">
              <span className="font-display text-[34px] leading-none text-accent">{i + 1}</span>
              <h3 className="mt-4 text-[15px] font-semibold">{s.t}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>
      </Reveal>

      {/* Database card */}
      <Reveal className="group">
      <section className="mx-auto max-w-6xl px-4 md:px-6 py-12">
        <div className="grid items-center gap-10 rounded-2xl border border-line bg-card p-5 shadow-card md:p-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:p-12">
          <div>
            <h2 className="font-display text-[32px] leading-[1.08] md:text-[44px]">Indian startups that raised in 2026, ranked against your background</h2>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-muted">
              Each startup comes with its founders, its latest round in ₹ crore, and the open roles its careers page lists.
            </p>
            <ButtonLink href="/database" className="mt-6">Browse the database <ArrowRight size={14} /></ButtonLink>
          </div>
          <ul className="grid gap-2.5">
            {sectors.map(([name, n], si) => (
              <li key={name} className="grid grid-cols-[150px_1fr] items-center gap-3 text-[13px]">
                <span className="truncate text-muted">{name}</span>
                <span className="h-2.5 overflow-hidden rounded-sm bg-raised">
                  <span className="block h-full origin-left rounded-sm bg-ink transition-transform duration-1000 ease-[var(--ease-out)] [transform:scaleX(0)] group-data-[shown]:[transform:scaleX(var(--w))]" style={{ ["--w" as string]: n / maxSector, transitionDelay: `${300 + si * 80}ms` }} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
      </Reveal>

      {/* Difference */}
      <Reveal>
      <section className="mx-auto max-w-6xl px-4 md:px-6 py-12">
        <h2 className="font-display text-[32px] leading-tight md:text-[44px]">What it does that a mail-merge doesn&apos;t</h2>
        <div className="mt-8 overflow-hidden rounded-xl border border-line bg-card shadow-card">
          <div className="grid grid-cols-[minmax(0,1fr)_56px_minmax(0,1.3fr)] gap-3 border-b border-line bg-panel px-5 py-2.5 text-xs text-muted">
            <span />
            <span>Others</span>
            <span>Here</span>
          </div>
          {DIFF.map((d, i) => (
            <div key={d.what} className={`grid grid-cols-[minmax(0,1fr)_56px_minmax(0,1.3fr)] items-center gap-3 md:grid-cols-[minmax(0,1.1fr)_120px_minmax(0,1.6fr)] md:gap-4 px-5 py-3.5 text-[13px] ${i ? "border-t border-line" : ""}`}>
              <span className="font-medium">{d.what}</span>
              <span className="text-faint">{d.usual ? <Check size={15} /> : <Minus size={15} />}</span>
              <span className="flex items-start gap-2 text-muted"><Check size={15} className="mt-px shrink-0 text-accent" />{d.here}</span>
            </div>
          ))}
        </div>
      </section>
      </Reveal>

      {/* FAQ */}
      <Reveal>
      <section id="faq" className="mx-auto max-w-6xl scroll-mt-20 px-4 md:px-6 py-12">
        <div className="grid gap-10 rounded-2xl border border-line bg-card p-5 shadow-card md:p-8 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)] md:p-12">
          <h2 className="font-display text-[36px] leading-none md:text-[52px]">Questions</h2>
          <div className="divide-y divide-line">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-4 first:pt-0">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[21px]">
                  {f.q}
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line-strong text-muted transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      </Reveal>

      {/* Closing CTA */}
      <Reveal>
      <section className="mx-auto max-w-6xl px-4 md:px-6 pb-16 pt-8 text-center">
        <h2 className="font-display text-[34px] leading-tight md:text-[48px]">From resume to your first draft in a few minutes.</h2>
        <ButtonLink href={cta.href} variant="primary" className="mt-6 px-5 py-2.5 text-[14px]">
          {cta.label} <ArrowRight size={16} />
        </ButtonLink>
      </section>
      </Reveal>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-6 text-xs text-muted">
          <Wordmark />
          <span>© 2026 Common Ground</span>
          <nav className="flex gap-5">
            <Link href="/privacy" className="hover:text-ink">Privacy</Link>
            <Link href="/terms" className="hover:text-ink">Terms</Link>
            <a href="https://github.com/Prabhav54/common-ground_proffr_concept_" target="_blank" rel="noreferrer" className="hover:text-ink">Source code</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}

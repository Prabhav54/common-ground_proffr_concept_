# Common Ground

A small tool for finding Indian startup founders you have a real connection with, and writing them a short, specific cold email. Built for the Proofr take-home.

You add your resume and say what you want. The app ranks founders by actual overlap with you, and every score comes with the evidence behind it. You can open a founder's profile, look at how their email address would be found, then write, edit and test-send a draft. **Test sends go only to your own inbox.** No founder is ever emailed from this app.

- Live: https://founder-outreach-one.vercel.app
- Code: https://github.com/Prabhav54/founder-outreach
- Methodology doc: `[ME: add public Google Doc link]`

## What's in it

| Screen | What it does |
| --- | --- |
| Landing (`/`) | What the tool does, a live example ranked from the real database for a made-up student, the database and email method in numbers, and an FAQ. |
| Your background | Upload a PDF (or paste text) and answer five questions. A rule-based parser pulls out education, experience, projects and skills, and you can edit every fact before saving. |
| People | Every founder ranked against you. The score is the sum of the reasons shown, for example a shared school (+25), a shared employer (+20), work in their sector (+15) or an open role that fits (+10), shown as a five-bar fit meter. Tabs for shared ties and "Hiring now". Tick founders (or "Select top 10") and draft all their emails at once. |
| Review queue | The drafts from a batch, one after another: edit in place, send a test to yourself, skip or discard, with the founder's background and open roles beside the email. Keyboard: J/K, S, Ctrl+Enter. |
| Profile | The founder's background and the company's last round, with source links, open roles from the careers page, plus the email finder: DNS/MX status, mail provider, catch-all risk and scored address guesses. |
| Draft | A grounded draft in one of three tones, written only from listed facts. A live check flags any name or number in your edits that the facts don't support. Send a test to yourself. |
| Outreach | Drafts and test sends, status, follow-up date (five days after sending by default) and notes. |
| Startups | 250 companies, with founders researched for 226 of them (428 people). Search, sector and stage filters, sort by newest round. |
| How emails are found | The email-finding method step by step, results on the real sample, and the cost per 1,000 founders. |

## Running it locally

```bash
npm install
npm run setup        # migrate + seed a local SQLite file (local.db)
npm run dev          # http://localhost:3000
```

No keys are needed. Without SMTP settings, test sends go to an [Ethereal](https://ethereal.email) inbox, which captures mail without delivering it, and the app shows a preview link. To get the test email in your real inbox, copy `.env.example` to `.env.local` and fill in the `SMTP_*` values (a Gmail app password works).

Optional: run [Ollama](https://ollama.com) locally (`ollama pull qwen2.5:7b-instruct`) and set `OLLAMA_BASE_URL`. The app will then ask the local model to rewrite the template draft. A rewrite is kept only if it passes the grounding check and stays under the word limit; otherwise the template is used and the reason is shown.

Other scripts:

```bash
npm test                 # vitest: parser, matching, verifier, generator, send guard
npm run typecheck
npm run data:build       # rebuild data/startups.json from data/source + data/research
npm run verify:sample    # DNS-check every researched founder -> data/email-verification-report.json
npm run hiring:fetch     # read careers pages (robots.txt respected) -> data/hiring.json
npx tsx scripts/smtp-probe.ts name@domain.com   # mailbox probe; needs outbound port 25 (VPS only)
```

## Deploying

On Vercel, add the Turso integration (it sets `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`). The `vercel-build` script runs migrations and the seed before `next build`; the seed is an upsert, so running it on every deploy is safe.

## How it's built

Next.js (App Router) with TypeScript, Tailwind, Drizzle ORM and libSQL. It uses SQLite locally and Turso when deployed. There are no paid APIs and no hosted LLM.

```
src/
  modules/            pure logic, unit-tested, no React
    profile/          PDF text (unpdf) -> rule-based fact parser -> profile store
    matching/         TF-IDF + weighted overlaps -> score with reasons
    email-verifier/   name patterns, MX lookup (system DNS, DoH fallback), provider + risk, SMTP probe
    email-generator/  grounded template, optional Ollama rewrite, grounding check
    outreach/         send guard, mailer (SMTP or Ethereal), tracker
    directory/        reads companies/people, ranks them, caches DNS checks
    hiring/           open roles from data/hiring.json, matched to the roles you want
    queue/            batch drafting and the review queue
  app/                pages and route handlers (thin: validate, call a module, respond)
  features/           client components per screen
  components/         layout and small UI primitives
data/
  source/             raw rows from my three target lists
  research/           founder research batches, every fact with a source URL
  startups.json       merged, validated dataset that gets seeded
scripts/              migrate, seed, build dataset, verify sample, careers pages, smtp probe
```

The send guard (`src/modules/outreach/guard.ts`) is the one piece that must not fail. A test send is refused unless the recipient is the test address saved in your profile, isn't on any startup domain in the database (subdomains included), and isn't one of the generated founder guesses. It has its own tests.

## The data

153 companies come from three target lists I built earlier, each row with its round, investors, product and a teardown idea; 8 more come from my outreach dashboard (`data/source/dashboard-additions.json`); 89 more come from October–November 2026 funding roundups (`scripts/data/nov-2026-roundups.mjs`, expanded by `scripts/add-roundups.mjs`). For 226 of them I researched the founders by hand from public pages: company sites, funding news, and incubator and investor pages. Only facts with a source URL were recorded, and anything I couldn't find is left blank. Company domains were checked with DNS-over-HTTPS. Domains that resolve but that I haven't matched to the company's own site are flagged "unconfirmed" in the UI.

`data/email-verification-report.json` is the result of running the finder over all 428 founders: 214 of 223 domains have MX records (170 Google Workspace, 26 Microsoft 365, 8 Zoho), one publishes a null MX, and 404 founders get a best guess on a domain that accepts mail. That is a DNS-level result, not a mailbox-level one. The methodology doc explains the difference and what it would cost to close the gap.

`data/hiring.json` comes from `npm run hiring:fetch`, which reads each researched company's homepage and careers page (after checking robots.txt) and, where a job board with a public postings API is linked (Lever, Greenhouse, Ashby, Workable), lists the roles from it. Of 70 domains: 12 list roles in a readable way (89 roles: 2 from a job-board API, 10 read from the careers page itself), 21 more have a careers page whose roles need JavaScript, 5 disallow crawling in robots.txt, and 31 have no careers link. A board with hundreds of roles is treated as a hiring marketplace, not the company's own openings.

## Limits I know about

- The resume parser is rule-based and tuned to common one-page layouts. It will miss things on unusual layouts, which is why every fact is editable.
- "MX verified" means the domain accepts mail, not that the mailbox exists. A mailbox check needs port 25, which Vercel and most home connections block.
- Sessions are anonymous cookies, with no login. Clearing cookies starts fresh.
- Founder research covers 226 of 250 companies. The rest show as "Founder not researched" rather than guessed.

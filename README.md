# Common Ground

Find Indian startup founders you have a real connection with, and write them a short, specific cold email.

You add your resume and say what you want. The app ranks founders of recently funded startups by actual overlap with you, with the evidence behind every score. You open a founder, write or edit a draft, and send it from your own Gmail after confirming the address. Drafts only say what your profile backs up: a checker flags any name, number or offered piece of work that isn't in your profile, and an open role is named only when the company actually lists it.

- Live: https://getcommonground.vercel.app
- Code: https://github.com/Prabhav54/common-ground_proffr_concept_
- Methodology doc: `[ME: add public Google Doc link]`

## What's in it

| Screen | What it does |
| --- | --- |
| Landing (`/`) | What the tool does, a live example ranked from the real database for a sample profile, and an FAQ. |
| Your background | Upload a PDF (or paste text), pick roles (or type your own), sectors, stages and cities. A rule-based parser pulls out education, experience, projects and skills, and every fact is editable. Connect Gmail to send. Every other screen redirects here until a profile exists. |
| People | Every founder ranked against you. The score is the sum of the reasons shown, for example a shared school (+25), a shared employer (+20), work in their sector (+15) or an open role that fits (+10), shown as a five-bar fit meter. Tabs for shared ties and "Hiring now". Tick founders (or "Select top 10") and draft all their emails at once. |
| Review queue | The drafts from a batch, one after another: edit the address and the email in place, send a test to yourself or send for real, skip or discard. Keyboard: J/K, S. |
| Profile | The founder's background, the company's last round, open roles from the careers page, and the email finder: DNS/MX status, mail provider, catch-all risk and ranked address guesses. |
| Draft | A draft in one of three tones, written only from your facts. Send a test to yourself, or send to the founder from your Gmail after a confirmation. |
| Outreach | Every real send with recipient, date, a link to the Gmail thread, a follow-up date five days out, status and notes. |
| Startups | Every startup with founders on file and a 2026 round. Search, sector chips, stage filter, "Hiring now", sorting and pagination. |

## Running it locally

```bash
npm install
npm run setup        # migrate + seed a local SQLite file (local.db)
npm run dev          # http://localhost:3000
```

Everything except sending works with no keys. To sign in and send, create a Google OAuth client (Web application, Gmail API enabled, redirect URI `http://localhost:3000/api/auth/callback/google`), then copy `.env.example` to `.env.local` and set `AUTH_SECRET`, `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`. The app asks only for `gmail.send`: it can send as you, never read your mail.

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

On Vercel, add the Turso integration (it sets `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`) and the three `AUTH_*` variables, and add the production callback URL to the OAuth client. The `vercel-build` script runs migrations and the seed before `next build`; the seed is an upsert, so running it on every deploy is safe.

## How it's built

Next.js (App Router) with TypeScript, Tailwind, Drizzle ORM and libSQL. It uses SQLite locally and Turso when deployed. Google sign-in and Gmail sending are implemented directly against Google's OAuth 2.0 (PKCE) and Gmail REST endpoints with Web Crypto, so there is no auth or mail library; refresh tokens are encrypted (AES-GCM) before they are stored. There are no paid APIs and no hosted LLM.

```
src/
  modules/            pure logic, unit-tested, no React
    profile/          PDF text (unpdf) -> rule-based fact parser -> profile store
    matching/         TF-IDF + weighted overlaps -> score with reasons
    email-verifier/   name patterns, MX lookup (system DNS, DoH fallback), provider + risk, SMTP probe
    email-generator/  grounded template, optional Ollama rewrite, grounding check
    outreach/         send guard, tracker
    accounts/         Google users, encrypted tokens, moving pre-sign-in data to the account
    gmail/            RFC 2822 message building and sending through the Gmail API
    directory/        reads companies/people, ranks them, caches DNS checks
    hiring/           open roles from data/hiring.json, matched to the roles you want
    queue/            batch drafting and the review queue
  app/                pages and route handlers (thin: validate, call a module, respond)
  features/           client components per screen
  components/         layout and small UI primitives
data/
  source/             raw company rows
  research/           founder research batches, every fact with a source URL
  startups.json       merged, validated dataset that gets seeded
scripts/              migrate, seed, build dataset, verify sample, careers pages, smtp probe
```

The send guard (`src/modules/outreach/guard.ts`) runs before every send: nothing goes out without a connected Gmail; a test always goes to your own address, whatever was typed; a real send needs a well-formed address and an explicit confirmation. Data cleaning lives in `src/modules/directory/clean.ts`: only startups with founders on file and a 2026 round are listed, stages map to one enum, amounts are shown in ₹ crore (USD converted at ₹88 per $1), sectors map to nine categories, and descriptions are one clean line.

## The data

Companies come from Indian funding coverage from April to November 2026, plus company sites, merged and de-duplicated by `scripts/build-startups.ts`. Founders were researched from public pages: company sites, funding announcements, and incubator and investor pages. Anything that couldn't be found is left blank rather than guessed. The build keeps only startups with founders on file and a 2026 round, and every count in the UI is computed from the seeded data.

`data/hiring.json` comes from `npm run hiring:fetch`, which reads each company's homepage and careers page (after checking robots.txt) and, where a job board with a public postings API is linked (Lever, Greenhouse, Ashby, Workable), lists the roles from it. Email addresses, LinkedIn pages and form links are not treated as careers pages.

## Limits

- The resume parser is rule-based and tuned to common one-page layouts. It will miss things on unusual layouts, which is why every fact is editable.
- Suggested founder addresses come from the company's likely email format and a DNS check that the domain accepts mail. They are not verified mailboxes.
- While the Google OAuth app is in testing mode, only accounts added as test users can sign in and send.
- Replies aren't read automatically (the app has no inbox access); mark a thread as replied in Outreach.

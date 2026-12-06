# Common Ground: methodology

Draft for the public Google Doc. The headings are the nine the brief asks for, in order. Lines marked `[ME: …]` are mine to fill in or confirm before publishing.

## 1. Approach

The problem with cold emails to founders isn't writing them. It's that most say nothing the founder can check. So I built the tool around one rule: every claim in an email must trace back to a fact, and every fact must trace back to either my resume or a public source.

That rule decided the rest:

- **Ranking** is a sum of explainable overlaps (same school, same employer, work in their space, the role I want, an open role on their careers page, sector, stage, city), so the reason a person is ranked high is also the opening line of the email.
- **Writing** starts from a template filled with those facts, not from a free-form model, so it can't invent a mutual friend or a funding figure.
- **Email finding** is shown as a method with its confidence, not as a magic answer.
- **Sending** happens from the user's own Gmail, only after they review the draft and confirm the recipient.

`[ME: one or two lines on why this matters to you personally, e.g. how you've been doing outreach for your own search]`

## 2. Data sourcing

**Companies (220 listed).** The raw set has 250 rows. 153 come from three target lists I built for my own internship search: Indian startups that raised mostly between April and October 2026, each with round, amount, investors, product, a best-fit role and a teardown idea. I merged the three lists, de-duplicated by company (215 rows became 153), bucketed stages and normalised cities. The build script is `scripts/build-startups.ts`, and the merged file is validated with Zod before seeding. Eight more (Cent, RevRag AI, Beco, Clinikally, Ownly, Peakflo, Third Wave Coffee, Weekday) come from my own outreach dashboard and live in a separate source file so their origin stays visible. The last 89 come from October–November 2026 funding coverage (Inc42 weekly funding reports, Entrackr, YourStory, company press releases); each row keeps the deal URL it came from. The build then keeps only startups whose founders are researched and whose last round is in 2026, and drops two that aren't startups (a restaurant and a rental platform). That leaves 220. It also maps stages to one list, converts every amount to ₹ crore (USD at ₹88 per $1), maps sectors to nine categories and rewrites each description as one line (`src/modules/directory/clean.ts`).

**Founders (416 across the 220 listed companies; 428 researched in total).** These were researched from public pages, using web search (Parallel, through Composio) to find them and reading the pages themselves: company "about" pages, funding announcements in Indian startup media, incubator and investor portfolio pages, and university pages. For each person I recorded name, role, education, prior companies and notable facts, with at least one source URL. If I couldn't find something, it stays empty. The UI says "not found", never "none".

**Domains.** I checked each with DNS-over-HTTPS. Several obvious guesses turned out to belong to unrelated businesses (for example, `oorjaa.in` is a lighting company and `homerun.co` is an HR tool), so I corrected them from the company's own site. Three domains I couldn't confirm are flagged in the UI.

**Open roles.** `scripts/fetch-hiring.ts` reads each researched company's homepage and the careers page it links to, after checking robots.txt, and lists roles from a job board's public postings API when the site links one (Lever, Greenhouse, Ashby, Workable; a slug is never guessed). Otherwise it reads short role titles from the careers page HTML. Of 70 domains, 12 list readable roles (89 in total), 21 more have a careers page that needs JavaScript, 5 disallow crawling and 31 have no careers link. One board returned 1,361 roles: that was Weekday, a hiring marketplace, so boards over 150 roles are treated as not the company's own.

**What I did not do.** I didn't scrape LinkedIn or any site whose terms forbid it, and I didn't use paid enrichment APIs. I meant to use Crustdata for enrichment, but the account had no credits, so every fact here comes from open pages. That limits depth: of the 416 listed founders, 323 have no prior-company data I could source publicly, and 363 have no education on record. Company websites missing from the news coverage were found by search and recorded in `data/source/domains.json`. Fewer known schools and employers means fewer "same college" and "same employer" matches, so most ranking leans on your work and preferences. `[ME: confirm this matches how you sourced the target lists]`

## 3. Email-finding method

For a founder at a company domain:

1. **Patterns.** Generate the usual local parts (`first`, `first.last`, `firstlast`, `flast`, `f.last`, `firstl`, `first_last`, `last`), each with a prior. The priors are my working assumption from public addresses at small Indian startups, where `first@` is the most common. They are not a measured dataset.
2. **Domain check.** Look up MX records. The system resolver is tried first; if port 53 is blocked, it falls back to DNS-over-HTTPS (Cloudflare), which sends only the domain name. Outcomes: MX found, A record only, null MX (RFC 7505: the domain accepts no mail), or no such domain.
3. **Provider and risk.** The MX host identifies the provider (Google Workspace, Microsoft 365, Zoho, forwarders, shared hosting). Microsoft 365 tenants often accept any recipient (catch-all), so a mailbox probe there proves little. Google usually answers honestly.
4. **Evidence.** One real address at the company, from a blog post, GitHub commit, press release or podcast notes, tells you the pattern. When the user supplies one, the matching guess goes to 90 confidence and the others drop to 5.
5. **Mailbox probe (optional).** `scripts/smtp-probe.ts` connects to the MX on port 25 and asks `RCPT TO` for the address and for a random address at the same domain. It stops before `DATA`, so nothing is sent. If both are accepted, the domain is catch-all and the result is "unknown". This needs outbound port 25, which Vercel and most home ISPs block, so it is a local or VPS script, not a feature of the hosted app.

**Results on the real sample** (`data/email-verification-report.json`, run over all 428 researched founders and 223 domains, before the listing filter above):

| | |
| --- | --- |
| Domains with MX | 214 |
| A record only | 8 |
| Null MX | 1 |
| Google Workspace / Microsoft 365 / Zoho / other | 170 / 26 / 8 / 10 |
| Founders with a best guess on a mail-accepting domain | 404 of 428 |

"MX verified" here means the domain takes mail, not that the mailbox exists. `[ME: if you test a few guesses by sending to yourself from a VPS, or confirm patterns from public addresses, add the hit rate here; that is the number reviewers will care about]`

## 4. Matching and personalisation

**Matching.** This is deterministic and explainable. Points per signal add up to 100:

| Signal | Points | Example evidence shown |
| --- | --- | --- |
| Same school | 25 | "You: B.Tech at IIT Guwahati. Sudarshan also studied there." |
| Same school network (IIT↔IIT, IIM↔IIM) | 8 | |
| Same prior employer | 20 | names normalised ("Flipkart (VP)" = "Flipkart") |
| Your work in their space | 15 | a project or job mentioning a sector keyword |
| Role you want | 12 | the roles you pick (or type) vs the company's best-fit role |
| Open role that fits | 10 (6 if only the head noun matches) | "Runable's careers page lists \"Product Designer\"", with a link to the posting |
| Preferred sector / stage / city | 5 / 3 / 3 | |
| Text similarity | up to 7 | TF-IDF cosine between resume and company text, with the shared terms shown |

"IIT" or "NIT" on its own names a family, not a campus, so it only ever counts as the same network, never the same school. A founder with no overlap scores 0 and the UI says so. Because few people share everything, the UI shows the score as a five-bar meter with a word (Strong, Good, Fair, Light) instead of a bare "32/100". On my own resume nobody shares my school (no NIT Rourkela founders in the set), so my top matches are driven by sector work and role fit. I'd rather show that honestly than inflate it.

**Review at speed.** You can tick founders (or take the top 10) and draft all their emails at once. Drafts land in a review queue that works like an inbox: edit the address and the email in place, send a test to yourself or send for real, skip or discard, with the founder's background and open roles beside the email. A batch never overwrites a draft you have edited and skips anyone already contacted.

**Personalisation.** The draft opens with the strongest shared fact (school, then employer, then my most relevant project), references the company's most recent milestone if it's from this year or last, offers to walk the founder through the user's most relevant project, and ends with one specific ask. An opening is named in the subject or ask only when the company's careers page lists that role; otherwise the email is general. Drafts stay under 130 words. A grounding check flags any proper noun or number in the subject or body that isn't in the listed facts, and any offer or claim of work the user's profile doesn't contain, for both model rewrites and the user's own edits. A rewrite that fails is discarded.

## 5. Tools and AI used

- **In the product:** no hosted AI. The parser, matcher and writer are rule-based. Optionally, a local open-source model through Ollama (`qwen2.5:7b-instruct` by default) rewrites the template; its output is accepted only if it passes the grounding check and the word limit.
- **Libraries:** Next.js, Drizzle ORM, libSQL/Turso, unpdf (PDF text), Zod, Vitest, lucide-react. Google sign-in (OAuth 2.0 with PKCE) and Gmail sending are written directly against Google's endpoints with Web Crypto, so no auth or mail library.
- **While building:** I used Claude Code as a coding assistant for scaffolding, tests and some of the founder research lookups. I reviewed the output and kept only facts with a source. `[ME: say this in your own words and how you checked its work]`

## 6. Tech stack and architecture

Next.js App Router with TypeScript and Tailwind, deployed on Vercel. The database is SQLite via libSQL: a local file in development and Turso in production, with one schema and migrations through Drizzle.

The logic lives in `src/modules/*` as plain TypeScript with no React, each module with its own tests: profile, matching, email-verifier, email-generator, outreach, directory, accounts and gmail. Route handlers only validate input with Zod, call a module and return JSON. Pages are server components that call the modules directly, and client components handle editing.

Data flow: resume PDF → text (unpdf) → facts (rule-based) → user edits → saved per session (moved to the account on Google sign-in) → ranked against companies/people → draft from facts → grounding check → send guard → Gmail (API when signed in, otherwise Gmail's compose window) → tracker row with a follow-up date.

The send guard runs before every in-app send: nothing goes out without a connected Gmail; a test always goes to the user's own address, whatever was typed; a real send needs a well-formed address (no header injection) and an explicit confirmation step. Gmail tokens are encrypted (AES-GCM) before they are stored, and the app asks only for `gmail.send`, so it can't read the mailbox.

## 7. Costs

For 1,000 founders. Vendor prices are from their public pricing as I understood it in December 2026. `[ME: re-check each vendor's pricing page before publishing]`

| Route | Software cost per 1,000 | Notes |
| --- | --- | --- |
| This build (DIY) | ~$0 | DoH lookups are free; Vercel hobby + Turso free tier cover a demo |
| + SMTP probing | ~$5/month VPS | needs port 25 and a clean IP; throttle to avoid blocklists |
| Hunter (Starter, ~$49/mo for 2,000 credits) | ~$25 to find, ~$37 to find + verify | 1 credit per found email, 0.5 per verification |
| Verification only (MillionVerifier / NeverBounce / ZeroBounce) | ~$4 / ~$8 / ~$9 | after you have guesses |

The cost that dominates is founder research, not email finding. By hand it took me about `[ME: minutes]` minutes per company, so 1,000 founders (~500 companies) is about `[ME: hours]` hours. The way to bring that down without breaking site terms is the funding-news pipeline in section 9.

## 8. Limitations and trade-offs

- **Rule-based parsing over an LLM parser.** It is predictable and free, but brittle on unusual resume layouts. I made every fact editable instead of trusting extraction.
- **DNS-level, not mailbox-level, verification on the hosted app.** Being honest about "domain accepts mail" beats a fake "verified" badge. Mailbox checks need port 25, so they live in a script.
- **Pattern priors are assumptions.** Without a measured dataset, confidence numbers are relative, not calibrated probabilities.
- **Coverage.** Only startups with researched founders and a 2026 round are listed (220 of 250). The rest are left out rather than shown half-empty.
- **Google sign-in is optional.** Without it, the app works on an anonymous session and sends through Gmail's compose window, so the tracker relies on the user clicking "Mark as sent". Signed in, sends go through the Gmail API and are tracked automatically, but while the OAuth app is unverified only listed test users can sign in.
- **Template voice.** Template emails read a bit uniform. The Ollama rewrite helps when available, and the user is expected to edit.

`[ME: add the trade-off you'd revisit first with more time]`

## 9. Beyond the product

`[ME: pick the ones you believe in and rewrite in your words]`

- **Funding-news pipeline.** Pull new rounds from RSS feeds of Indian startup media and investor blogs, extract company, round and founders, and queue them for a quick human check. That keeps the database fresh without scraping anything that forbids it.
- **Pattern learning across companies.** Every confirmed address (a reply, a bounce, a public address) updates pattern priors by company size and mail provider, turning my assumed priors into measured ones.
- **Reply-aware follow-ups.** Connect the user's inbox read-only, mark replies automatically, and suggest a follow-up only when there has been no reply.
- **Warm paths.** Use the same overlap engine to find a second-degree route (alumni of your college who work at the startup) before cold-emailing the founder.

# Common Ground: methodology

Live app: https://getcommonground.vercel.app · Code: https://github.com/Prabhav54/founder-outreach

**At a glance (database and founder emails).** 220 Indian startups that raised in 2026, with 416 founders. I started from 250 companies: 153 from target lists I built for my own internship search, 8 from my outreach tracker and 89 from October and November 2026 funding coverage (Inc42, Entrackr, YourStory, press releases). I kept the ones whose founders I could research from public pages and whose last round was in 2026. To find a founder's email, the app generates the usual address patterns, checks that the company domain accepts mail (MX lookup), identifies the mail provider and flags catch-all risk. One real address from the company pins the pattern. 404 of the 428 researched founders get a best guess on a domain that accepts mail. A mailbox-level SMTP check exists as a script. Cost: about $0 per 1,000 founders the way I built it, or $25 to $40 per 1,000 with a paid finder.

## 1. Approach

Most cold emails to founders fail because they say nothing the founder can check or care about. I set one rule and built around it: every line in an email must trace back to a fact in the sender's resume or a public fact about the founder.

That rule shaped each part:

- The ranking adds up overlaps you can name (same college, same past employer, your work in their space, an open role that fits), so the reason someone ranks high is also the first line of the email.
- The writer fills a template from those facts instead of free-generating, so it cannot invent a mutual friend, a number or a project.
- A checker reads the final draft, including your own edits, and flags any name, number or offer your profile doesn't back.
- Email finding shows its confidence instead of a fake "verified" badge.
- Sending goes from your own Gmail, one email at a time, after you read it.

From the brief I built the five screens it asks for (background, ranked people, profile, review and send, tracking), then spent the remaining time on what decides whether a founder replies: who you pick, why now, and whether the email is true. `[ME: one or two lines on why this matters to you, e.g. your own outreach this year]`

## 2. Data sourcing

I wanted startups I would actually apply to, so I began with my own target lists: Indian startups that raised between April and October 2026, each with round, investors, product, a role that would fit me and an idea for a teardown I could send. `[ME: one line on how you chose them: sectors, stage, what made you want to work there]` I added 89 companies from October and November 2026 funding reports so the set covers the latest rounds.

For each company I researched founders from public pages: the company site, funding announcements, incubator and investor pages. I recorded name, role, education, past companies and notable facts, each with a source URL. Anything I couldn't find stays empty. I didn't scrape LinkedIn or any site whose terms forbid it, and I used no paid enrichment.

A build script merges the sources, removes duplicates, validates every row and cleans it: one list of stages, amounts in ₹ crore (dollars converted at ₹88), nine sectors and a one-line description per company. It drops companies without researched founders, rounds before 2026 and two businesses that aren't startups. That leaves 220 startups and 416 founders.

Open roles come from each company's careers page, after checking robots.txt, or from a job board's public API (Lever, Greenhouse, Ashby, Workable). Of 70 domains, 12 list readable roles (89 in total), 21 need JavaScript, 5 disallow crawling and 31 have no careers link. One board returned 1,361 roles. That was a hiring marketplace, not the company, so boards above 150 roles are ignored.

## 3. Email-finding method

1. Patterns. Generate `first`, `first.last`, `firstlast`, `flast`, `f.last`, `firstl`, `first_last` and `last`, each with a prior. `first@` is the most common at small Indian startups in the addresses I've seen. These priors are my assumption, not a measured dataset.
2. Domain check. Look up MX records through the system resolver, falling back to DNS over HTTPS when port 53 is blocked. Outcomes: MX found, A record only, null MX (accepts no mail) or no domain.
3. Provider and risk. The MX host names the provider. Microsoft 365 tenants often accept any recipient, so a probe there proves little; Google usually answers honestly.
4. Evidence. One real address at the company (a blog post, a GitHub commit, a press release) shows the pattern. The matching guess goes to 90 confidence and the rest drop to 5.
5. Mailbox probe. A script asks the mail server whether the address and a random address exist, and stops before sending anything. If both are accepted, the domain is catch-all and the result is "unknown". It needs outbound port 25, which Vercel and most home connections block, so it runs from a small VPS.

Results on the real sample (428 researched founders, 223 domains): 214 domains have MX records, 8 have only an A record and 1 publishes a null MX. Providers: 170 Google Workspace, 26 Microsoft 365, 8 Zoho, 10 other. 404 founders get a best guess on a domain that accepts mail. That proves the domain takes mail, not that the mailbox exists. `[ME: if you check 10 to 20 guesses against public addresses, add the hit rate here]`

Cost per 1,000 founders: about $0 for this pipeline; about $5 a month for a VPS to add SMTP probing; about $25 to find and $37 to find and verify with Hunter's Starter plan (about $49 a month for 2,000 credits); $4 to $9 for verification alone with MillionVerifier, NeverBounce or ZeroBounce. `[ME: re-check these prices]` Founder research costs far more than email finding. It took me about `[ME]` minutes per company.

## 4. Matching and personalisation

Every founder gets points for overlaps with you, and the score is the sum. Each point shows up in the UI as a chip with its evidence, so no part of a score is hidden.

| Signal | Points | Rule |
| --- | --- | --- |
| Same college | 25 | exact campus; "IIT" alone counts only as the same network (8) |
| Same past employer | 20 | names normalised, so "Flipkart (VP)" matches "Flipkart" |
| Your work in their space | 15 | one specific word (UPI, dark store, LLM) or two common ones (delivery, stock) in your projects or jobs |
| Role you want | 12 | a role the company likely needs, read from its open roles and what it builds (8 when only its sector suggests it) |
| Open role that fits | 10 | a listed opening close to your target role, linked to the posting |
| Raised recently | 5 | round in the last two months (3 within four months), when teams hire most |
| Sector, stage, city you chose | 4, 2, 2 | your stated preferences |
| Shared skills | up to 5 | TF-IDF similarity between your resume and what the company does, shown only when the shared words are real skills or domain terms |

Three rules keep the list reliable:

- Weak evidence doesn't count. A project that mentions "stock" once is not fintech experience, so common words need a second hit. Filler words like "research" or "intern" are never shown as shared terms, and the comparison uses what the company does, not my research notes.
- The right person first. For engineering and data roles the CTO ranks first within a company; for other roles, the CEO.
- No one's job search baked in. Role fit comes from each company's own hiring and product, never from a hand-picked role, so every user is ranked on the same evidence.
- Variety at the top. A second founder from the same startup drops a few places, a light version of maximal marginal relevance re-ranking (Carbonell and Goldstein, 1998), so the top ten covers ten companies instead of three.

Few founders share a college or employer with any one student, so the score is shown as a five-bar meter with a word (Strong, Good, Fair, Light), and a founder with no overlap scores zero instead of a guessed number. `[ME: one line on what your own top matches look like, e.g. "On my resume nobody shares NIT Rourkela, so my top matches come from sector work and role fit."]`

Personalisation. The email opens with the strongest shared fact, mentions the company's latest round if it's recent, offers to walk the founder through your most relevant project and ends with one ask. It names an opening only when the careers page lists that role; otherwise it's a general note. Drafts stay under 130 words. Before sending, a checker flags any name, number or offer the profile doesn't support, in both the generated text and your edits.

## 5. Tools and AI used

The product has no hosted AI. The resume parser, ranking and writer are rule based, so they're free, fast and give the same answer twice. An open-source model (Qwen 2.5 7B through Ollama) can rewrite the draft when run locally; its rewrite is kept only if it passes the same checker and word limit.

While building, I used Claude Code for scaffolding, tests and refactors, and web search (Parallel, through Composio) to find public pages for founder research. I planned to use Crustdata for enrichment, but the account had no credits, so every fact comes from open pages. `[ME: in your own words, how you checked the AI's work]`

Free tools: Next.js, Drizzle ORM, libSQL and Turso, unpdf for PDF text, Zod, Vitest, Cloudflare DNS over HTTPS, Vercel's free tier.

## 6. Tech stack and architecture

Next.js (App Router) with TypeScript and Tailwind, deployed on Vercel. SQLite via libSQL: a local file in development and Turso in production, with Drizzle migrations.

All logic lives in plain TypeScript modules with their own tests: profile parsing, matching, email finding, email writing, outreach tracking, accounts and Gmail. Route handlers only validate input, call a module and return JSON, so the logic can move to a worker or another frontend unchanged.

Flow: resume PDF → text → facts → your edits → ranked founders → draft from facts → claim checker → send guard → Gmail → tracker row with a follow-up date.

Sending. Signed in with Google, the app sends through the Gmail API with only the `gmail.send` permission, so it can't read your mailbox; tokens are encrypted before they're stored. Without signing in, each email opens in Gmail's compose window, filled in, and you mark it as sent. Sign-in is optional and free, and nothing else needs a key. During the assignment I sent only test emails to myself.

I chose this stack because one person can run it for free, SQLite is enough for this data, and keeping logic out of React makes it testable.

## 7. Costs

Running it today costs nothing: Vercel and Turso free tiers, DNS over HTTPS, no paid APIs.

At 10,000 users, hosting and the database would still be small (a few tens of dollars a month). The real costs would be founder data and email verification. Buying verification costs $4 to $9 per 1,000 addresses. Founder research is the expensive part, and the funding-news pipeline in section 9 is how I'd cut it. `[ME: adjust after re-checking prices]`

## 8. Limitations and trade-offs

- Thin founder data. 323 of 416 founders have no past companies on record and 363 have no education, so college and employer matches are rare. I'd rather leave a field empty than guess it.
- The roles a company likely needs are inferred from its open roles, its product and its sector. Only 12 companies list roles in a readable way, so for the rest it's an informed guess, and it scores lower.
- Email checks stop at the domain. Mailbox checks need port 25, so they live in a script.
- The pattern priors are my assumption, so confidence numbers compare guesses with each other; they aren't calibrated probabilities.
- The resume parser is rule based. It's predictable and free but misses unusual layouts, which is why every fact is editable.
- The Google sign-in app is unverified, so only listed test users can sign in, and Google expires their access after 7 days. The compose-window path works for everyone.
- Template emails can read alike. The local model helps, and you're expected to edit.

`[ME: the trade-off you'd revisit first with more time]`

## 9. Beyond the product

What I'd add, in order:

1. Follow-ups that stop on a reply. Two follow-ups, then stop, cancelled automatically when the founder replies. That needs read access to the thread, which I left out on purpose. Similar tools such as Lynx Reach already automate follow-ups.
2. Warm paths before cold emails. Use the same overlap engine to find alumni or former colleagues at the startup and ask them for a referral first, as Jobright does with LinkedIn contacts.
3. Funding alerts. Watch Indian startup news for new rounds, add the company, and notify users whose profile matches, since the weeks after a round are when teams hire.
4. Learn from outcomes. Record which reasons led to replies and use that to re-weight the ranking per user. Vendor reply-rate statistics disagree by an order of magnitude, so I'd trust a holdout test on our own sends over published numbers.
5. Measured email patterns. Every reply, bounce and public address updates the pattern priors by company size and mail provider, turning my assumptions into data.
6. Better matching for free. Hybrid scoring (BM25 plus local open-source embeddings plus the ESCO skills taxonomy), the approach strong systems used in TalentCLEF 2026, still running without paid APIs.
7. Proof of work in the email. Generate a short teardown of the founder's product from public reviews and attach it, so the email offers something before it asks. That fits Proofr's community: candidates show their work, and startups see why each one fits.
8. Guardrails that protect replies: a daily cap per sender, spaced sends and a warning when a draft looks like a template. Small, targeted sends do better than bulk ones, and Gmail penalises senders whose spam-report rate passes 0.3%.

To scale it, I'd move research and enrichment into a queue of background workers, use Postgres with pgvector for search, cache DNS results, rate-limit Gmail per user, and track reply rate and interviews per 10 emails as the two numbers that matter.

As product owner, I'd keep it narrow: students and early-career people writing to startups in India. I'd make "interviews per 10 emails" the headline metric and build the startup side next, so founders who get these emails can see a ranked list of people who wrote with a real reason. `[ME: rewrite this paragraph in your own words]`

Sources I checked: Carbonell and Goldstein, MMR (https://www.cs.cmu.edu/~jgc/publication/MMR_DiversityBased_Reranking_SIGIR_1998.pdf); Google's email sender guidelines (https://support.google.com/mail/answer/14229414); Jobright referrals (https://jobright.ai/job-referral); TalentCLEF 2026 system papers (https://ceur-ws.org/Vol-4283/paper480.pdf, https://ceur-ws.org/Vol-4283/paper487.pdf); Revelio Labs on post-funding hiring (https://www.reveliolabs.com/news/business/startups-are-hiring-less-and-raising-more/).

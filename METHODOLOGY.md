# Common Ground: methodology

Methodology · Prabhav Khare · December 2026

App: https://getcommonground.vercel.app · Code: https://github.com/Prabhav54/common-ground_proffr_concept_

220 Indian startups that raised in 2026, with 416 founders. I started with 250: 153 from target lists I built for my own internship search, 8 from my outreach tracker and 89 from October and November funding news (Inc42, Entrackr, YourStory). I kept the ones whose founders I could research from public pages and whose last round was in 2026. To find a founder's email, the app tries the usual address patterns, checks that the company's domain accepts mail, reads the mail provider and flags catch-all risk. One real address from the company fixes the pattern. 392 of the 416 founders get a guess on a domain that accepts mail. Cost per 1,000 founders: close to ₹0 as built, or ₹2,200 to ₹3,300 with a paid finder.

## 1. Approach

I've been cold-emailing startups for my own internship search, so I knew where these emails fail. They go to the wrong person, or they say nothing the founder can check. I built the tool around one rule: every line in an email has to come from something true, either a fact on the sender's resume or a public fact about the founder.

That rule decided the rest. People are ranked by overlaps you can name (same college, same past employer, your work in their space, an open role that fits), so the reason someone ranks high is also the email's opening line. Drafts are filled from those facts instead of being free-written, so nothing gets invented. Before you send, a checker reads the draft, your edits included, and flags any name, number or offer your profile doesn't back. Emails go out from your own Gmail, one at a time.

I built the five screens in the brief first: background, ranked people, profile, review and send, tracking. Then I spent the rest of the time on what decides a reply: who you write to, why now, and whether the email is true.

## 2. Data sourcing

I started from my own target lists, so every company on them is one I'd want to work at. Each row has the round, investors, product and a role I could fill. I added 89 companies from October and November 2026 funding reports to cover the latest rounds.

Founders came from public pages: company sites, funding announcements, and incubator and investor pages. For each one I noted name, role, education, past companies and anything notable, with a source link. If I couldn't find something, I left it empty. I didn't scrape LinkedIn or any site that forbids it, and I didn't pay for enrichment.

A build script merges the sources, removes duplicates and validates every row. It puts stages on one scale, shows amounts in ₹ crore (dollar rounds converted at ₹88), maps companies to nine sectors and keeps one line per description. Companies without researched founders, rounds before 2026 and two businesses that aren't startups are dropped. That leaves 220 startups and 416 founders.

Open roles come from each company's careers page, after checking robots.txt, or from a job board's public API (Lever, Greenhouse, Ashby, Workable). Of 70 domains, 12 list readable roles (89 in all), 21 need JavaScript, 5 block crawlers and 31 have no careers page. One board returned 1,361 roles. That was a hiring marketplace, so boards with more than 150 roles are ignored.

## 3. Email-finding method

1. Guess the address. Try first, first.last, firstlast, flast, f.last and a few others, ranked by how common they are at small Indian startups. The ranking is my own judgement, not measured data.
2. Check the domain. Look up its MX records, falling back to DNS over HTTPS when DNS is blocked. A domain can accept mail, have no mail server, or publish a Null MX record (RFC 7505) refusing mail.
3. Read the provider. Microsoft 365 often accepts any address, so a check there proves little. Google usually answers honestly.
4. Use real evidence. One real address from the company (a blog post, a GitHub commit, a press release) shows its pattern. That guess goes to 90% confidence and the rest drop to 5%.
5. Check the inbox (optional). A script asks the mail server whether the address exists and stops before sending anything. It needs port 25, which Vercel and home connections block, so it runs from a small VPS.

Across the final 220 startups (416 founders, 218 company domains): 208 domains accept mail, 8 have no mail server, 1 refuses all mail and 1 doesn't resolve. 164 use Google Workspace, 26 Microsoft 365, 8 Zoho and 10 something else. 392 founders get a guess on a domain that accepts mail. That proves the domain takes mail, not that the inbox exists. I haven't measured a hit rate yet; checking 20 guesses against public addresses is next.

| Route | Cost per 1,000 founders |
|---|---|
| As built: DNS checks on free tiers | About ₹0 |
| Add inbox checks from a small VPS | About ₹450 a month |
| Hunter Starter, find and verify | ₹2,200 to ₹3,300 |
| Verification only (MillionVerifier, NeverBounce, ZeroBounce) | ₹350 to ₹800 |

_Prices from each vendor's public pricing in December 2026, at ₹88 to the dollar. Finding emails is the cheap part; researching founders takes far more time._

## 4. Matching and personalisation

Each founder gets points for what you share, and the score is the total. Every point shows in the app with its evidence, so nothing in a score is hidden.

| What you share | Points | How it's checked |
|---|---|---|
| Same college | 25 | Same campus. "IIT" alone only counts as the same network (8). |
| Same past employer | 20 | Names cleaned, so "Flipkart (VP)" matches "Flipkart". |
| Your work in their space | 15 | One specific word (UPI, dark store, LLM) or two common ones in your projects or jobs. |
| A role they likely need | 12 | From their open roles and what they build. 8 if only their sector suggests it. |
| An open role that fits | 10 | A listed opening close to the role you want, linked to the post. |
| They raised recently | 5 | Round in the last two months (3 within four), when teams hire most. |
| Your sector, stage, city | 4, 2, 2 | The preferences you picked. |
| Shared skills | up to 5 | Text similarity, shown only when the shared words are real skills. |

A few rules keep the list honest. A project that mentions "stock" once isn't fintech experience, so common words need a second match. Words like "research" or "intern" never count as shared skills. Role fit comes from each company's own hiring and product, so my job search isn't baked into anyone else's ranking. For engineering and data roles the CTO comes first at each company, and the CEO for other roles. A second founder from the same startup drops down the list, so the top ten covers ten companies instead of three. This is a light version of maximal marginal relevance (Carbonell and Goldstein, 1998).

Few founders share a college or employer with any one student. On my own resume nobody shares NIT Rourkela, so my top matches come from sector work and role fit. The app shows the score as a five-bar meter with a word (Strong, Good, Fair, Light), and a founder with no overlap scores zero.

The email opens with the strongest shared fact, mentions the company's recent round, offers to walk the founder through your most relevant project and ends with one ask. It names an opening only when the careers page lists it; otherwise it stays general. Drafts stay under 130 words.

## 5. Tools and AI used

The product doesn't call any hosted AI. Reading the resume, scoring founders and writing the draft are rule based. That keeps them instant and free, and they can't make up a claim.

A local open-source model (Qwen 2.5 7B through Ollama) is optional. If it's running, it rewrites the draft's tone, and the rewrite is kept only if it passes the same claim checker.

While building, I used Claude Code to help write code and tests, and reviewed each change before keeping it. For founder research I used web search (Parallel, through Composio) to find public pages and noted only what they said. I planned to use Crustdata for enrichment, but the account had no credits.

Free tools: Next.js, Drizzle, Turso, unpdf, Zod, Vitest, Cloudflare DNS and Vercel.

## 6. Tech stack and architecture

Next.js and TypeScript, deployed on Vercel. The database is SQLite through libSQL: a local file in development and Turso in production.

`Resume PDF → Editable Facts → Rule-Based Scorer → Grounded Draft → Claim Checker → Send Guard → Gmail / Tracker`

The logic lives in src/modules, one folder per job, each with its own tests: profile, matching, email-generator, email-verifier, outreach, queue, hiring, directory, accounts and gmail. Pages and API routes only check the input and call these modules.

Signing in with Google is optional. Signed in, emails go through Gmail with send-only access, and tokens are stored encrypted. Without signing in, each email opens in Gmail ready to send. During the assignment I only sent test emails to myself.

I chose this stack because it runs for free, one person can maintain it, and SQLite is enough for this much data.

## 7. Costs

Running it today costs nothing: Vercel and Turso free tiers, free DNS lookups and no paid APIs. As it grows, the cost follows the size of the founder database more than the number of users, because email checks are cached and shared. The real cost is keeping founder data fresh.

| Monthly cost | Current MVP | 1,000 users | 10,000 users |
|---|---|---|---|
| Hosting (Vercel) | ₹0 (Hobby) | ₹1,800 (Pro) | ₹4,500 (Pro + usage) |
| Database | ₹0 (Turso free) | ₹450 (Turso) | ₹2,200 (Postgres) |
| Email verification (₹350 to ₹800 per 1k) | ₹0 (DNS only) | ₹1,800 to ₹4,000 (5k founders) | ₹7,000 to ₹16,000 (20k founders) |
| Founder data refresh | Manual | ₹500 (scheduled jobs) | ₹2,000 (worker server) |
| Total | ₹0 | About ₹4,500 to ₹7,000 | About ₹16,000 to ₹25,000 |

_Estimates at ₹88 to the dollar, assuming the founder database grows to about 5,000 and 20,000 founders, each re-verified once a month._

## 8. Limitations and trade-offs

- Founder data is thin. 323 of 416 founders have no past companies on record and 363 have no education, so college and employer matches are rare. I'd rather leave a field empty than guess it.
- Only 12 companies list open roles in a readable way. For the rest, the roles they need are an informed guess from product and sector, and they score lower.
- Email checks stop at the domain. Inbox checks need port 25, so they live in a script.
- The address patterns are ranked by judgement, so confidence numbers compare guesses with each other rather than give real odds.
- The resume parser is rule based. It's predictable and free but misses unusual layouts, so every fact is editable.
- Google sign-in is unverified, so only test users can sign in and their access lasts 7 days. The open-in-Gmail path works for everyone.

## 9. Beyond the product

1. Referral before cold email. Use the same overlap engine to find alumni or ex-colleagues at the startup and ask them first. Jobright does this with LinkedIn contacts.
2. Funding alerts. Watch Indian startup news, add new rounds, and tell matching users that week, since teams hire right after raising.
3. Follow-ups that stop on a reply. Two nudges at most, cancelled when the founder answers.
4. Learn from replies. Record which reasons led to replies and re-weight the ranking per user. Published reply-rate benchmarks disagree by about ten times, so I'd trust tests on our own sends.
5. Proof of work in the email. Attach a one-page teardown of the founder's product built from public reviews, so the email gives something before it asks.
6. Measured email patterns and send limits. Every reply and bounce updates the pattern odds, and a daily cap keeps users well under the spam limits in Google's email sender guidelines.

To scale it, I'd move research and enrichment into background workers, switch to Postgres with pgvector, cache DNS results and rate-limit Gmail per user. I'd track two numbers: replies and interviews per ten emails.

As the product owner, I'd keep it narrow: students and early-career people writing to Indian startups, with interviews per ten emails as the main metric. The next side to build is the founder's: a ranked list of the people who wrote in, each with the reason they fit. That's where it meets what Proofr does, helping startups hire from a community.

_References: Carbonell and Goldstein, The Use of MMR, Diversity-Based Reranking (SIGIR 1998); Google, Email sender guidelines; Jobright, Job referrals._

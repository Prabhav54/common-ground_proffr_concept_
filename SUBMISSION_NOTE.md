# Submission note

**Links:** app https://founder-outreach-one.vercel.app · code https://github.com/Prabhav54/founder-outreach · methodology `[ME: Google Doc URL]`

**Database.** 250 Indian startups that raised between April and November 2026: three target lists and the outreach dashboard I made for my own job search, plus 89 from October–November funding roundups. For 226 of them I researched the founders: 428 people, with education, prior companies and notable facts, and every fact linked to a public source. Domains were confirmed with DNS. Nothing was scraped from sites that forbid it; LinkedIn was not used. Careers pages were read where robots.txt allows: 12 startups list 89 open roles, which feed ranking ("hiring for the role you want") and the email's ask.

**Email approach.** Generate the common address patterns for a founder's name, check the company domain's MX records, detect the mail provider (Google, Microsoft, Zoho), and score each guess by pattern prior plus DNS result plus catch-all risk. One real address at a company, from a blog post, a GitHub commit or a press release, pins the pattern and lifts confidence to 90. On the full set, 404 of 428 founders get a guess on a domain that accepts mail. A mailbox-level SMTP check is written but only runs from a machine with port 25 open.

**Cost per 1,000 founders.** About $0 in software the way this is built, plus about $5 a month for a VPS if you want SMTP probing. The real cost is research time, roughly `[ME: minutes per founder]` minutes per founder. Buying it instead costs roughly $25–40 per 1,000 with Hunter's Starter plan, or $4–9 per 1,000 for verification alone. The full breakdown is in the methodology doc.

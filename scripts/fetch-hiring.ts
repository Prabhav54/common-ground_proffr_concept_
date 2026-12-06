/**
 * Hiring signal: for each startup with a known domain, find its careers page
 * and, when it uses a job board with a public postings API, list the open roles.
 *
 *   npx tsx scripts/fetch-hiring.ts            # all companies with a domain
 *   npx tsx scripts/fetch-hiring.ts snabbit    # one company
 *
 * Rules it keeps:
 * - robots.txt is read first and any disallowed path is skipped.
 * - Only the homepage and the careers page linked from it are fetched.
 * - Roles come only from job boards' public posting APIs (Lever, Greenhouse,
 *   Ashby, Workable), which exist so that sites can list jobs. A board slug is
 *   used only when the company's own site links to it, never guessed.
 * Output: data/hiring.json (committed; the app reads it at build time).
 */
import fs from "node:fs";
import path from "node:path";
import { HiringFileSchema, type CompanyHiring, type OpenRole } from "../src/types/hiring";

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "data/hiring.json");
const UA = "FounderOutreachBot/0.1 (student project; reads careers pages once)";
const TIMEOUT_MS = 9000;
const MARKETPLACE_ROLES = 150;

type Company = { id: string; name: string; domain: string | null };

async function get(url: string, accept = "text/html"): Promise<Response | null> {
  try {
    const res = await fetch(url, {
      headers: { "user-agent": UA, accept },
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return res.ok ? res : null;
  } catch {
    return null;
  }
}

/** Minimal robots.txt check for the `*` group: longest matching Allow/Disallow wins. */
async function robotsFor(origin: string): Promise<(p: string) => boolean> {
  const res = await get(`${origin}/robots.txt`, "text/plain");
  if (!res) return () => true;
  const lines = (await res.text()).split(/\r?\n/).map((l) => l.replace(/#.*/, "").trim());
  const rules: { allow: boolean; path: string }[] = [];
  let inStar = false;
  for (const l of lines) {
    const [k, ...rest] = l.split(":");
    const v = rest.join(":").trim();
    const key = k?.toLowerCase();
    if (key === "user-agent") inStar = v === "*";
    else if (inStar && (key === "disallow" || key === "allow") && v) rules.push({ allow: key === "allow", path: v });
  }
  return (p: string) => {
    let best: { allow: boolean; path: string } | null = null;
    for (const r of rules) {
      const prefix = r.path.replace(/\*.*$/, "").replace(/\$$/, "");
      if (p.startsWith(prefix) && (!best || prefix.length > best.path.length)) best = { allow: r.allow, path: prefix };
    }
    return best ? best.allow : true;
  };
}

const BOARD_PATTERNS: { board: CompanyHiring["board"]; re: RegExp }[] = [
  { board: "lever", re: /https?:\/\/jobs\.lever\.co\/([a-z0-9-]+)/i },
  { board: "greenhouse", re: /https?:\/\/(?:job-boards|boards)\.greenhouse\.io\/(?:embed\/job_board\?for=)?([a-z0-9-]+)/i },
  { board: "ashby", re: /https?:\/\/jobs\.ashbyhq\.com\/([a-z0-9-]+)/i },
  { board: "workable", re: /https?:\/\/apply\.workable\.com\/([a-z0-9-]+)/i },
];

const OTHER_BOARDS = /(keka\.com\/careers|darwinbox\.in|zohorecruit\.|freshteam\.com|wellfound\.com\/company|instahyre\.com|cutshort\.io|notion\.site|recruitee\.com|breezy\.hr|smartrecruiters\.com)/i;

function findBoard(html: string): { board: CompanyHiring["board"]; slug: string } | null {
  for (const { board, re } of BOARD_PATTERNS) {
    const m = html.match(re);
    if (m && m[1] && !["embed", "v1"].includes(m[1])) return { board, slug: m[1] };
  }
  return null;
}

function findCareersLink(html: string, origin: string): string | null {
  const anchors = [...html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)];
  for (const [, href, inner] of anchors) {
    const text = inner.replace(/<[^>]+>/g, " ").toLowerCase();
    if (/careers?|jobs|join us|we'?re hiring|work with us/.test(text) || /\/(careers?|jobs|join-us|work-with-us)\b/i.test(href)) {
      try {
        return new URL(href, origin).toString();
      } catch {
        continue;
      }
    }
  }
  return null;
}

const ROLE_WORD = /\b(engineer|developer|analyst|scientist|designer|manager|intern|associate|executive|architect|specialist|consultant|marketer|writer|head of|lead|sde|recruiter|accountant|representative|director|officer)\b/i;
const NOT_A_ROLE = /^(from|talk to|every|ai agents|lead (enrichment|generation)|full-funnel)\b|·|t&c|registration|damaged/i;
const LOCATION_TAIL = /\s+(Bangalore|Bengaluru|Mumbai|Delhi|New Delhi|Gurugram|Gurgaon|Remote|Hyderabad|Pune|Noida|Chennai)\b.*$/;


/**
 * Reads role titles out of a careers page's own HTML: short text in headings or
 * job links that contains a role word. Only used when no job board API exists.
 */
function rolesFromPage(html: string, pageUrl: string): OpenRole[] {
  const clean = (t: string) => t.replace(/s*Read mores*$/i, "").replace(LOCATION_TAIL, "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/\s+/g, " ").trim();
  const seen = new Set<string>();
  const out: OpenRole[] = [];
  // Job links first (they carry a URL), then any short text node: most careers
  // pages are rendered by site builders that put titles in plain divs.
  const candidates = [
    ...[...html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map((m) => ({ text: clean(m[2]), href: m[1] as string | null })),
    ...[...html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, "").matchAll(/>([^<>]{6,70})</g)].map((m) => ({ text: clean(m[1]), href: null as string | null })),
  ];
  for (const { text: raw, href } of candidates) {
    const text = raw.replace(LOCATION_TAIL, "").trim();
    if (text.length < 6 || text.length > 70 || !ROLE_WORD.test(text)) continue;
    if (!/^[A-Z]/.test(text) || text.split(" ").length > 9 || /[.!?:]$|\. |\||@|\d{3,}|we |you |our /i.test(text)) continue;
    if (/^(view|see|apply|explore|join|our|meet|about|why|life at|open (roles|positions))\b/i.test(text) || /careers|all jobs|openings/i.test(text)) continue;
    if (NOT_A_ROLE.test(text)) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    let url = pageUrl;
    try {
      if (href) url = new URL(href, pageUrl).toString();
    } catch {}
    out.push({ title: text, url, location: null, team: null });
    if (out.length >= 25) break;
  }
  return out;
}

async function rolesFromBoard(board: CompanyHiring["board"], slug: string): Promise<OpenRole[] | null> {
  const asJson = async (url: string) => {
    const r = await get(url, "application/json");
    return r ? ((await r.json()) as unknown) : null;
  };
  if (board === "lever") {
    const d = (await asJson(`https://api.lever.co/v0/postings/${slug}?mode=json`)) as
      | { text: string; hostedUrl: string; categories?: { location?: string; team?: string } }[]
      | null;
    return d?.map((p) => ({ title: p.text, url: p.hostedUrl, location: p.categories?.location ?? null, team: p.categories?.team ?? null })) ?? null;
  }
  if (board === "greenhouse") {
    const d = (await asJson(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs`)) as
      | { jobs: { title: string; absolute_url: string; location?: { name?: string } }[] }
      | null;
    return d?.jobs.map((j) => ({ title: j.title, url: j.absolute_url, location: j.location?.name ?? null, team: null })) ?? null;
  }
  if (board === "ashby") {
    const d = (await asJson(`https://api.ashbyhq.com/posting-api/job-board/${slug}`)) as
      | { jobs: { title: string; jobUrl: string; location?: string; department?: string }[] }
      | null;
    return d?.jobs.map((j) => ({ title: j.title, url: j.jobUrl, location: j.location ?? null, team: j.department ?? null })) ?? null;
  }
  if (board === "workable") {
    const d = (await asJson(`https://apply.workable.com/api/v1/widget/accounts/${slug}`)) as
      | { jobs: { title: string; url: string; city?: string; department?: string }[] }
      | null;
    return d?.jobs.map((j) => ({ title: j.title, url: j.url, location: j.city ?? null, team: j.department ?? null })) ?? null;
  }
  return null;
}

async function checkCompany(c: Company): Promise<CompanyHiring> {
  const base: CompanyHiring = { companyId: c.id, checkedAt: new Date().toISOString(), status: "no_site", careersUrl: null, board: null, rolesFrom: null, roles: [] };
  if (!c.domain) return base;
  const origin = `https://${c.domain}`;
  const allowed = await robotsFor(origin);
  if (!allowed("/")) return { ...base, status: "blocked_by_robots" };

  const home = await get(origin);
  if (!home) return base;
  const homeHtml = await home.text();
  const homeOrigin = new URL(home.url).origin;

  let board = findBoard(homeHtml);
  let careersUrl = board ? null : findCareersLink(homeHtml, homeOrigin);
  // Single-page sites often render links with JavaScript, so try the usual paths.
  // A page only counts if its <title> says careers or jobs: SPAs answer 200 for any path.
  if (!board && !careersUrl) {
    for (const p of ["/careers", "/jobs", "/career"]) {
      if (!allowed(p)) continue;
      const r = await get(`${homeOrigin}${p}`);
      if (!r) continue;
      const html = await r.text();
      const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.toLowerCase() ?? "";
      if (/career|job|hiring|join/.test(title) || findBoard(html)) {
        careersUrl = r.url;
        break;
      }
    }
  }

  if (!board && careersUrl) {
    const u = new URL(careersUrl);
    const sameSite = u.hostname.endsWith(c.domain);
    if (sameSite && !allowed(u.pathname)) return { ...base, status: "blocked_by_robots", careersUrl };
    board = findBoard(careersUrl);
    if (!board) {
      const page = await get(careersUrl);
      if (page) {
        const html = await page.text();
        board = findBoard(html) ?? findBoard(page.url);
      }
    }
  }

  if (board) {
    const roles = await rolesFromBoard(board.board, board.slug);
    // A board with hundreds of roles is a hiring marketplace listing clients' jobs, not the company's own.
    if (roles && roles.length > MARKETPLACE_ROLES) return { ...base, status: "careers_page", board: board.board, careersUrl: careersUrl ?? boardUrl(board.board, board.slug) };
    if (roles) return { ...base, status: "roles_listed", rolesFrom: "board", board: board.board, careersUrl: careersUrl ?? boardUrl(board.board, board.slug), roles };
  }
  if (careersUrl) {
    const other = OTHER_BOARDS.test(careersUrl);
    let roles: OpenRole[] = [];
    const u = new URL(careersUrl);
    if (!other && u.hostname.endsWith(c.domain) && allowed(u.pathname)) {
      const page = await get(careersUrl);
      if (page) roles = rolesFromPage(await page.text(), page.url);
    }
    // One match on a page is more often a stray phrase than a job.
    if (roles.length >= 2) return { ...base, status: "roles_listed", rolesFrom: "page", careersUrl, roles };
    return { ...base, status: other ? "careers_page_other_board" : "careers_page", careersUrl };
  }
  return { ...base, status: "no_careers_link" };
}

function boardUrl(board: CompanyHiring["board"], slug: string): string {
  return {
    lever: `https://jobs.lever.co/${slug}`,
    greenhouse: `https://job-boards.greenhouse.io/${slug}`,
    ashby: `https://jobs.ashbyhq.com/${slug}`,
    workable: `https://apply.workable.com/${slug}`,
  }[board!];
}

async function main() {
  const { companies } = JSON.parse(fs.readFileSync(path.join(ROOT, "data/startups.json"), "utf8")) as { companies: Company[] };
  const only = process.argv[2];
  const todo = companies.filter((c) => c.domain && (!only || c.id === only));
  const previous = fs.existsSync(OUT) ? HiringFileSchema.parse(JSON.parse(fs.readFileSync(OUT, "utf8"))) : null;
  const results = new Map((previous?.companies ?? []).map((h) => [h.companyId, h]));

  let i = 0;
  const workers = Array.from({ length: 6 }, async () => {
    while (i < todo.length) {
      const c = todo[i++];
      const h = await checkCompany(c);
      results.set(c.id, h);
      console.log(`${h.status.padEnd(26)} ${String(h.roles.length).padStart(3)} roles  ${c.name}`);
    }
  });
  await Promise.all(workers);

  const out = HiringFileSchema.parse({
    generatedAt: new Date().toISOString(),
    companies: [...results.values()].sort((a, b) => a.companyId.localeCompare(b.companyId)),
  });
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n");
  const counts: Record<string, number> = {};
  for (const h of out.companies) counts[h.status] = (counts[h.status] ?? 0) + 1;
  console.log("\n", counts, `roles: ${out.companies.reduce((s, h) => s + h.roles.length, 0)}`);
}

main();

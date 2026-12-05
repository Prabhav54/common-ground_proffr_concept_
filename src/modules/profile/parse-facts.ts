/**
 * Rule-based resume parser. It is deliberately conservative: anything it
 * returns comes from a line in the resume, and the user can edit every fact
 * before it is used for matching or email writing.
 */
import type { EducationFact, ExperienceFact, ProfileFacts } from "@/types/profile";
import { emptyProfile } from "@/types/profile";
import { SKILLS, matchInstitution } from "@/lib/vocab";

type Section = "header" | "education" | "experience" | "projects" | "skills" | "achievements" | "activities" | "other";

const SECTION_PATTERNS: [Section, RegExp][] = [
  ["education", /^(education|academic)/i],
  ["experience", /^(work experience|experience|professional experience|employment|internships?)$/i],
  ["projects", /^(projects|personal projects|key projects)$/i],
  ["skills", /^(technical skills|skills|tech stack)$/i],
  ["achievements", /^(achievements|awards|certifications|achievements\/certifications)/i],
  ["activities", /^(leadership|extracurricular|activities|positions of responsibility|interests)/i],
  ["other", /^(relevant coursework|coursework|publications|summary|objective)$/i],
];

const MONTH = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?";
const DATE_RANGE = new RegExp(
  `(?:${MONTH}\\s+)?(?:19|20)\\d{2}\\s*(?:–|-|—|to)\\s*(?:(?:${MONTH}\\s+)?(?:19|20)\\d{2}|present|current|now)|(?:${MONTH}\\s+)(?:19|20)\\d{2}`,
  "i",
);
const ROLE_WORDS = /\b(intern|engineer|analyst|developer|manager|scientist|founder|associate|consultant|lead|designer|researcher|assistant|coordinator)\b/i;
const LINK_LABELS = /\b(github|live demo|certificate|portfolio|link|view datasets)\b/gi;
const DEGREE = /\b(bachelor of [a-z ]+|master of [a-z ]+|b\.?\s?tech|m\.?\s?tech|b\.?e\.?|m\.?e\.?|b\.?sc|m\.?sc|mba|pgdm|ph\.?d|bba|bca|mca|b\.?com)\b/i;

function sectionOf(line: string): Section | null {
  const clean = line.replace(/[:•]/g, "").trim();
  if (clean.length > 45) return null;
  for (const [section, re] of SECTION_PATTERNS) if (re.test(clean)) return section;
  return null;
}

function stripNoise(s: string): string {
  return s
    .replace(DATE_RANGE, "")
    .replace(LINK_LABELS, "")
    .replace(/[§ï#]/g, "")
    .replace(/\|\s*\|/g, "|")
    .replace(/\s*\|\s*$/g, "")
    .replace(/^\s*\|\s*/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function splitSections(lines: string[]): Map<Section, string[]> {
  const out = new Map<Section, string[]>();
  let current: Section = "header";
  for (const line of lines) {
    const s = sectionOf(line);
    if (s) {
      current = s;
      continue;
    }
    out.set(current, [...(out.get(current) ?? []), line]);
  }
  return out;
}

function parseName(header: string[]): string {
  const first = header[0] ?? "";
  if (first.length > 40 || /\d|@/.test(first)) return "";
  return first;
}

function parseEducation(lines: string[]): EducationFact[] {
  const facts: EducationFact[] = [];
  lines.forEach((line, i) => {
    const inst = matchInstitution(line);
    const looksLikeSchool = /\b(university|institute|college|school|iit|nit|iim|bits)\b/i.test(line);
    if (!inst && !looksLikeSchool) return;
    if (DEGREE.test(line) && !inst) return;
    const years = line.match(DATE_RANGE)?.[0];
    const next = lines[i + 1] ?? "";
    const degreeLine = DEGREE.test(line) ? line : DEGREE.test(next) ? next : "";
    const degree = degreeLine.match(DEGREE)?.[0];
    // Resumes often end the degree line with "City, State"; drop it before splitting on the comma.
    const field = degreeLine
      ? degreeLine
          .replace(DATE_RANGE, "")
          .replace(/\s+[A-Z][a-z]+,\s*[A-Z][a-z]+\s*$/, "")
          .split(",")[1]
          ?.trim()
      : undefined;
    facts.push({
      institution: inst?.name ?? stripNoise(line).split(",").slice(0, 2).join(",").trim(),
      degree: degree ? titleCase(degree) : undefined,
      field: field ? field.replace(/\s+(Rourkela|Odisha|India).*$/i, "").trim() || undefined : undefined,
      years,
    });
  });
  return dedupeBy(facts, (f) => f.institution);
}

function parseExperience(lines: string[]): ExperienceFact[] {
  const facts: ExperienceFact[] = [];
  lines.forEach((line, i) => {
    if (line.startsWith("•") || !DATE_RANGE.test(line)) return;
    const years = line.match(DATE_RANGE)?.[0];
    const head = stripNoise(line);
    const next = lines[i + 1] && !lines[i + 1].startsWith("•") ? lines[i + 1] : "";
    const headLabel = head.split("|")[0].trim();

    if (ROLE_WORDS.test(headLabel)) {
      const org = matchInstitution(next)?.name ?? stripNoise(next).split("|").pop()?.trim();
      facts.push({ company: org || headLabel, role: headLabel, years });
    } else {
      const role = stripNoise(next).split("|")[0].trim();
      facts.push({ company: headLabel, role: ROLE_WORDS.test(role) ? role : undefined, years });
    }
  });
  return facts;
}

function parseProjects(lines: string[]): ProfileFacts["projects"] {
  const projects: ProfileFacts["projects"] = [];
  lines.forEach((line, i) => {
    if (line.startsWith("•") || !DATE_RANGE.test(line)) return;
    const name = stripNoise(line).split("|")[0].trim();
    const firstBullet = lines.slice(i + 1).find((l) => l.startsWith("•"));
    projects.push({ name, summary: firstBullet?.replace(/^•\s*/, "") });
  });
  return projects;
}

function parseSkills(skillLines: string[], fullText: string): string[] {
  const found = new Set<string>();
  const lowerFull = fullText.toLowerCase();
  for (const skill of SKILLS) {
    const re = new RegExp(`(^|[^a-z0-9])${skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`);
    if (re.test(lowerFull)) found.add(skill);
  }
  for (const line of skillLines) {
    const items = line.replace(/^•\s*/, "").split(":").pop() ?? "";
    for (const raw of items.split(/,|·|\(|\)/)) {
      const item = raw.trim();
      if (item.length > 1 && item.length < 28) found.add(item);
    }
  }
  return [...found];
}

function parseActivities(lines: string[]): string[] {
  return lines
    .map((l) => l.replace(/^•\s*/, "").split(":")[0].trim())
    .filter((l) => l.length > 2 && l.length < 70);
}

export function parseFacts(text: string): ProfileFacts {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const sections = splitSections(lines);
  const facts = emptyProfile();

  facts.name = parseName(sections.get("header") ?? []);
  facts.education = parseEducation(sections.get("education") ?? []);
  facts.experience = parseExperience(sections.get("experience") ?? []);
  facts.projects = parseProjects(sections.get("projects") ?? []);
  facts.skills = parseSkills(sections.get("skills") ?? [], text);
  facts.interests = parseActivities(sections.get("activities") ?? []);

  const school = facts.education[0];
  const latestRole = facts.experience[0]?.role;
  facts.headline = [school && [school.degree, school.field].filter(Boolean).join(", ") + ` at ${school.institution}`, latestRole && `Previously ${latestRole}`]
    .filter(Boolean)
    .join(". ");
  return facts;
}

function titleCase(s: string): string {
  return s.replace(/\b([a-z])([a-z]*)/g, (word, first: string, rest: string) =>
    ["of", "and", "in"].includes(word) ? word : first.toUpperCase() + rest,
  );
}

function dedupeBy<T>(items: T[], key: (t: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((i) => {
    const k = key(i).toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

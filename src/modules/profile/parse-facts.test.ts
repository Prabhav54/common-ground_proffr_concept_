import { describe, expect, it } from "vitest";
import { parseFacts } from "./parse-facts";

const SAMPLE = `Asha Verma
asha@example.com | github.com/asha
Education
Indian Institute of Technology Bombay Jul 2022 – May 2026
Bachelor of Technology, Electrical Engineering Mumbai, Maharashtra
Experience
Data Engineering Intern | § GitHub May 2025 – Jul 2025
Zepto Bengaluru
• Built dbt models for dark store inventory.
Razorpay Jan 2025 – Mar 2025
Product Analyst Intern | Remote
• Defined payment success-rate KPIs.
Projects
Rainfall Forecaster | GitHub Jan 2025 – Apr 2025
Python · LightGBM
• Forecast district rainfall from IMD data.
Technical Skills
• Languages: Python, SQL, Go
Leadership & Extracurricular Activities
Captain, Inter-IIT Chess Team: Led a team of six.`;

describe("parseFacts", () => {
  const facts = parseFacts(SAMPLE);

  it("reads the name from the first line", () => {
    expect(facts.name).toBe("Asha Verma");
  });

  it("canonicalises the institution and keeps degree, field and years", () => {
    expect(facts.education[0]).toMatchObject({
      institution: "IIT Bombay",
      degree: "Bachelor of Technology",
      field: "Electrical Engineering",
      years: "Jul 2022 – May 2026",
    });
  });

  it("handles both role-first and company-first experience blocks", () => {
    expect(facts.experience).toEqual([
      { company: "Zepto Bengaluru", role: "Data Engineering Intern", years: "May 2025 – Jul 2025" },
      { company: "Razorpay", role: "Product Analyst Intern", years: "Jan 2025 – Mar 2025" },
    ]);
  });

  it("extracts projects with their first bullet as the summary", () => {
    expect(facts.projects[0]).toEqual({ name: "Rainfall Forecaster", summary: "Forecast district rainfall from IMD data." });
  });

  it("finds skills from the taxonomy and the skills section", () => {
    expect(facts.skills).toEqual(expect.arrayContaining(["Python", "SQL", "LightGBM", "Go"]));
  });

  it("returns empty facts rather than guessing on unstructured text", () => {
    const empty = parseFacts("just some words without any structure at all");
    expect(empty.education).toEqual([]);
    expect(empty.experience).toEqual([]);
  });
});

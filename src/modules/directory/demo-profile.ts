import { profileFactsSchema, type ProfileFacts } from "@/types/profile";

/**
 * A made-up student, used only on the landing page to show what a match
 * looks like before anyone uploads a resume. The founders and reasons shown
 * against it are real rows from the database; the student is not a real person
 * and the page says so.
 */
export const DEMO_PROFILE: ProfileFacts = profileFactsSchema.parse({
  name: "Aarav (example)",
  headline: "Final-year B.Tech, data and product analytics",
  education: [{ institution: "IIT BHU", degree: "B.Tech", field: "Mining Engineering", years: "2023–2027" }],
  experience: [{ company: "Practo", role: "Product Analyst Intern" }],
  skills: ["SQL", "Python", "A/B testing", "dashboards"],
  projects: [{ name: "Quick-commerce delivery time teardown", summary: "Compared promised vs actual delivery times across three quick-commerce apps in Bengaluru." }],
  targetRoles: ["Product Analyst"],
  preferredSectors: ["Quick Commerce", "AI Apps & B2B SaaS"],
  preferredCities: ["Bengaluru"],
});

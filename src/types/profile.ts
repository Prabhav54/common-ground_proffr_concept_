import { z } from "zod";

export const educationFactSchema = z.object({
  institution: z.string().min(2),
  degree: z.string().optional(),
  field: z.string().optional(),
  years: z.string().optional(),
});

export const experienceFactSchema = z.object({
  company: z.string().min(1),
  role: z.string().optional(),
  years: z.string().optional(),
});

export const projectFactSchema = z.object({
  name: z.string().min(1),
  summary: z.string().optional(),
});

export const profileFactsSchema = z.object({
  name: z.string().default(""),
  headline: z.string().default(""),
  education: z.array(educationFactSchema).default([]),
  experience: z.array(experienceFactSchema).default([]),
  skills: z.array(z.string()).default([]),
  projects: z.array(projectFactSchema).default([]),
  interests: z.array(z.string()).default([]),
  hometown: z.string().default(""),
  targetRoles: z.array(z.string()).default([]),
  preferredSectors: z.array(z.string()).default([]),
  preferredStages: z.array(z.string()).default([]),
  preferredCities: z.array(z.string()).default([]),
  openToRelocate: z.boolean().default(true),
});
export type ProfileFacts = z.infer<typeof profileFactsSchema>;
export type EducationFact = z.infer<typeof educationFactSchema>;
export type ExperienceFact = z.infer<typeof experienceFactSchema>;

export const onboardingAnswersSchema = z.object({
  targetRoles: z.array(z.string()).default([]),
  preferredSectors: z.array(z.string()).default([]),
  preferredStages: z.array(z.string()).default([]),
  preferredCities: z.array(z.string()).default([]),
  openToRelocate: z.boolean().default(true),
  hometown: z.string().default(""),
  interests: z.array(z.string()).default([]),
});
export type OnboardingAnswers = z.infer<typeof onboardingAnswersSchema>;

export function emptyProfile(): ProfileFacts {
  return profileFactsSchema.parse({});
}

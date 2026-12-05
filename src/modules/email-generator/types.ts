import type { FactUsed } from "@/types/outreach";

export type Draft = {
  subject: string;
  body: string;
  factsUsed: FactUsed[];
  provider: "template" | "ollama";
  wordCount: number;
  /** Why an LLM rewrite was not used, when it was attempted. */
  note?: string;
};

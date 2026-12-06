import type { MatchReason } from "@/modules/matching";

/** One row of the People screen, flattened for the client. */
export type DiscoverRow = {
  rank: number;
  score: number;
  reasons: MatchReason[];
  outreachStatus: string | null;
  person: {
    id: string;
    name: string;
    role: string;
    education: string[];
    priorCompanies: string[];
  } | null;
  company: {
    id: string;
    name: string;
    sector: string;
    stage: string;
    stageRaw: string;
    city: string | null;
    product: string;
    raise: string;
    roundDate: string;
    bestFitRole: string;
    hook: string;
    domain: string | null;
  };
  /** From the careers-page check: open roles when readable, else just the link. */
  hiring: { careersUrl: string | null; roles: { title: string; url: string }[] } | null;
};

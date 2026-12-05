import type { MatchReason } from "@/modules/matching";

/** One row of the Discover table, already flattened for the client. */
export type DiscoverRow = {
  rank: number;
  score: number;
  reasons: MatchReason[];
  person: { id: string; name: string; role: string } | null;
  company: {
    id: string;
    name: string;
    sector: string;
    stage: string;
    stageRaw: string;
    city: string | null;
    product: string;
    raise: string;
  };
};

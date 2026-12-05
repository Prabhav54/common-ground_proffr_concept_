export type MatchCompany = {
  id: string;
  name: string;
  sector: string;
  stage: string;
  city: string | null;
  product: string;
  hook: string;
  teardownIdea: string;
  bestFitRole: string;
  milestones: string[];
};

export type MatchPerson = {
  id: string;
  companyId: string;
  name: string;
  role: string;
  education: string[];
  priorCompanies: string[];
  notable: string[];
};

export type ReasonKind =
  | "school"
  | "school_network"
  | "company"
  | "domain_work"
  | "role_fit"
  | "sector"
  | "stage"
  | "city"
  | "text";

export type MatchReason = {
  kind: ReasonKind;
  /** Short chip text, e.g. "IIT Guwahati". */
  label: string;
  /** One line of evidence naming both sides. */
  detail: string;
  points: number;
};

export type MatchResult = {
  companyId: string;
  personId: string | null;
  score: number;
  reasons: MatchReason[];
};

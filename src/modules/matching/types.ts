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
  /** Month of the last round, e.g. "Nov 2026". */
  roundDate?: string | null;
  /** Open roles read from the company's careers page or job board, when known. */
  openRoles?: { title: string; url: string }[];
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
  | "hiring"
  | "timing"
  | "text";

export type MatchReason = {
  kind: ReasonKind;
  /** Short chip text, e.g. "IIT Guwahati". */
  label: string;
  /** One line of evidence naming both sides. */
  detail: string;
  points: number;
  /** Where the evidence can be checked, when it came from a page. */
  source?: string;
};

export type MatchResult = {
  companyId: string;
  personId: string | null;
  score: number;
  reasons: MatchReason[];
};

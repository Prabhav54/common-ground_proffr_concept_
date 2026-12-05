export { lookupDomain, type DomainLookup, type MxRecord } from "./dns";
export { generateCandidates, inferPattern, splitName, PATTERN_PRIORS, type PatternId } from "./patterns";
export { detectProvider, isRoleAccount, isFreeMail, PROVIDER_LABELS, type MailProvider } from "./risk";
export {
  checkDomain,
  scoreCandidates,
  verifyPerson,
  STATUS_TEXT,
  type DomainCheck,
  type PersonVerification,
  type ScoredCandidate,
  type VerificationStatus,
} from "./verify";

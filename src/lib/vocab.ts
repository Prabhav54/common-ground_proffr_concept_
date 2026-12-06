/**
 * Shared vocabularies. Kept as plain data so matching stays deterministic and
 * every overlap can be traced back to a line here.
 */

export type Institution = {
  id: string;
  name: string;
  /** Group used for weak "same network" overlaps, e.g. any IIT. */
  family?: string;
  /** A bare family name like "IIT": it can only ever count as the same network, never the same school. */
  generic?: boolean;
  aliases: string[];
};

export const INSTITUTIONS: Institution[] = [
  { id: "nit-rourkela", name: "NIT Rourkela", family: "nit", aliases: ["nit rourkela", "nitr", "national institute of technology rourkela", "national institute of technology, rourkela"] },
  { id: "iit-bombay", name: "IIT Bombay", family: "iit", aliases: ["iit bombay", "iitb", "iit-b", "indian institute of technology bombay"] },
  { id: "iit-delhi", name: "IIT Delhi", family: "iit", aliases: ["iit delhi", "iitd", "iit-d", "indian institute of technology delhi"] },
  { id: "iit-madras", name: "IIT Madras", family: "iit", aliases: ["iit madras", "iitm", "iit-m", "indian institute of technology madras"] },
  { id: "iit-kanpur", name: "IIT Kanpur", family: "iit", aliases: ["iit kanpur", "iitk", "indian institute of technology kanpur"] },
  { id: "iit-kharagpur", name: "IIT Kharagpur", family: "iit", aliases: ["iit kharagpur", "iit kgp", "iitkgp", "indian institute of technology kharagpur"] },
  { id: "iit-guwahati", name: "IIT Guwahati", family: "iit", aliases: ["iit guwahati", "iitg", "indian institute of technology guwahati"] },
  { id: "iit-roorkee", name: "IIT Roorkee", family: "iit", aliases: ["iit roorkee", "iitr", "indian institute of technology roorkee"] },
  { id: "iit-bhu", name: "IIT BHU", family: "iit", aliases: ["iit bhu", "iit (bhu)", "iit-bhu", "iit varanasi", "indian institute of technology (bhu)", "indian institute of technology bhu"] },
  { id: "iit-hyderabad", name: "IIT Hyderabad", family: "iit", aliases: ["iit hyderabad", "iith"] },
  { id: "iit-indore", name: "IIT Indore", family: "iit", aliases: ["iit indore"] },
  { id: "iit-gandhinagar", name: "IIT Gandhinagar", family: "iit", aliases: ["iit gandhinagar", "iitgn"] },
  { id: "iit-patna", name: "IIT Patna", family: "iit", aliases: ["iit patna"] },
  { id: "iit-ropar", name: "IIT Ropar", family: "iit", aliases: ["iit ropar"] },
  { id: "iit-jodhpur", name: "IIT Jodhpur", family: "iit", aliases: ["iit jodhpur"] },
  { id: "iit-bhubaneswar", name: "IIT Bhubaneswar", family: "iit", aliases: ["iit bhubaneswar"] },
  { id: "iit-ism", name: "IIT (ISM) Dhanbad", family: "iit", aliases: ["iit dhanbad", "iit (ism)", "iit ism", "ism dhanbad"] },
  { id: "iit", name: "an IIT", family: "iit", generic: true, aliases: ["iit", "indian institute of technology"] },
  { id: "nit-trichy", name: "NIT Trichy", family: "nit", aliases: ["nit trichy", "nit tiruchirappalli", "nitt"] },
  { id: "nit-warangal", name: "NIT Warangal", family: "nit", aliases: ["nit warangal", "nitw"] },
  { id: "nit-surathkal", name: "NIT Surathkal", family: "nit", aliases: ["nit surathkal", "nitk"] },
  { id: "nit-calicut", name: "NIT Calicut", family: "nit", aliases: ["nit calicut", "nitc"] },
  { id: "nit-kurukshetra", name: "NIT Kurukshetra", family: "nit", aliases: ["nit kurukshetra"] },
  { id: "nit", name: "an NIT", family: "nit", generic: true, aliases: ["nit", "national institute of technology"] },
  { id: "bits-pilani", name: "BITS Pilani", aliases: ["bits pilani", "birla institute of technology and science", "bits"] },
  { id: "iisc", name: "IISc Bangalore", aliases: ["iisc", "indian institute of science"] },
  { id: "iim-ahmedabad", name: "IIM Ahmedabad", family: "iim", aliases: ["iim ahmedabad", "iima"] },
  { id: "iim-bangalore", name: "IIM Bangalore", family: "iim", aliases: ["iim bangalore", "iimb"] },
  { id: "iim-calcutta", name: "IIM Calcutta", family: "iim", aliases: ["iim calcutta", "iimc"] },
  { id: "iim-lucknow", name: "IIM Lucknow", family: "iim", aliases: ["iim lucknow", "iiml"] },
  { id: "isb", name: "Indian School of Business", aliases: ["indian school of business", "isb"] },
  { id: "xlri", name: "XLRI Jamshedpur", aliases: ["xlri"] },
  { id: "vit", name: "VIT", aliases: ["vit", "vellore institute of technology"] },
  { id: "imt-ghaziabad", name: "IMT Ghaziabad", aliases: ["imt ghaziabad", "institute of management technology"] },
  { id: "bms", name: "BMS College of Engineering", aliases: ["bms college of engineering", "bmsce"] },
  { id: "siddaganga", name: "Siddaganga Institute of Technology", aliases: ["siddaganga institute of technology", "sit tumkur"] },
  { id: "nid", name: "National Institute of Design", aliases: ["national institute of design", "nid"] },
  { id: "stanford", name: "Stanford University", aliases: ["stanford"] },
  { id: "wharton", name: "Wharton", aliases: ["wharton"] },
  { id: "mit", name: "MIT", aliases: ["massachusetts institute of technology", "mit"] },
  { id: "georgetown", name: "Georgetown University", aliases: ["georgetown"] },
  { id: "rmit", name: "RMIT University", aliases: ["rmit"] },
];

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const aliasIndex = INSTITUTIONS.flatMap((inst) =>
  inst.aliases.map((alias) => ({ inst, re: new RegExp(`(^|[^a-z])${escapeRegExp(alias)}([^a-z]|$)`, "i"), len: alias.length })),
).sort((a, b) => b.len - a.len);

/** Finds the most specific known institution mentioned in a piece of text. */
export function matchInstitution(text: string): Institution | undefined {
  return aliasIndex.find(({ re }) => re.test(text))?.inst;
}

/** Lowercases and strips legal/TLD noise so "Zepto Pvt Ltd" and "Zepto" compare equal. */
export function normalizeOrg(name: string): string {
  return name
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/\b(private|pvt|ltd|limited|inc|llp|technologies|technology|labs|india)\b/g, " ")
    .replace(/\.(ai|com|in|io|co)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export const SKILLS: string[] = [
  "Python", "SQL", "R", "Java", "TypeScript", "JavaScript", "Go", "Rust", "C++",
  "Pandas", "NumPy", "Scikit-learn", "PyTorch", "TensorFlow", "LightGBM", "XGBoost", "LSTM",
  "PostgreSQL", "TimescaleDB", "SQLite", "MySQL", "MongoDB", "pgvector", "Redis", "BigQuery", "Snowflake",
  "ETL", "Data Pipelines", "Data Modeling", "Schema Design", "Data Warehousing", "Data Validation", "Data Quality",
  "Airflow", "dbt", "Spark", "Kafka", "Docker", "Kubernetes", "GitHub Actions", "Git", "FastAPI", "Flask", "REST APIs",
  "Cron Scheduling", "Power BI", "DAX", "Tableau", "Looker", "Excel", "Dashboards", "Metrics & Reporting",
  "Time-Series Forecasting", "Forecasting", "Machine Learning", "NLP", "LLMs", "Computer Vision",
  "A/B Testing", "Product Analytics", "Statistics", "Figma", "Next.js", "React", "Node.js",
];

/** Words that tie a person's own work to a sector, used for "you've built in this space" reasons. */
export const SECTOR_KEYWORDS: Record<string, string[]> = {
  "Quick Commerce": ["quick-commerce", "quick commerce", "q-commerce", "dark store", "blinkit", "zepto", "instamart", "10-minute", "delivery"],
  "Fintech & Insurance": ["upi", "payments", "npci", "lending", "credit", "fintech", "bank", "trading", "stock", "insurance", "claims", "underwriting"],
  Health: ["drug", "chembl", "clinical", "health", "patient", "medical", "molecule"],
  "Climate & Industrial": ["air quality", "aqi", "climate", "emissions", "weather", "water", "energy", "manufacturing", "robotics"],
  "Logistics & Mobility": ["logistics", "freight", "fleet", "route", "supply chain", "warehouse", "ev", "mobility"],
  "Consumer Brands": ["e-commerce", "ecommerce", "d2c", "brand", "catalog", "store pages", "consumer"],
  "Consumer Apps & Gaming": ["app reviews", "play store", "gaming", "consumer app", "retention", "edtech"],
  "AI & SaaS": ["llm", "saas", "automation", "nlp", "machine learning", "agents"],
  "AI & Deep Tech": ["llm", "inference", "gpu", "model serving", "satellite", "embeddings", "semiconductor", "hardware"],
};

export const ROLE_FAMILIES: Record<string, string[]> = {
  "Software Engineer": ["software engineer", "sde", "software developer", "engineer"],
  "Frontend Engineer": ["frontend", "front-end", "react", "ui engineer"],
  "Backend Engineer": ["backend", "back-end", "api", "platform engineer"],
  "Full-Stack Engineer": ["full stack", "full-stack", "fullstack"],
  "Mobile Engineer": ["android", "ios", "mobile", "flutter", "react native"],
  "ML Engineer": ["machine learning engineer", "ml engineer", "ai engineer", "applied scientist"],
  "Data Analyst": ["data analyst", "analytics", "analyst"],
  "Product Manager": ["product manager", "associate product manager", "apm", "product"],
  "Product Designer": ["product designer", "ux designer", "ui designer", "design"],
  Growth: ["growth", "growth marketing", "performance marketing"],
  Marketing: ["marketing", "brand", "social media"],
  Content: ["content", "copywriter", "writer"],
  Sales: ["sales", "business development", "account executive", "bdr", "sdr"],
  Operations: ["operations", "ops", "supply chain"],
  Strategy: ["strategy", "business strategy", "corporate development"],
  "Founder's Office": ["founder's office", "founders office", "chief of staff", "founder office"],
  Finance: ["finance", "fp&a", "accounting"],
  DevOps: ["devops", "sre", "site reliability", "infrastructure"],
  "Data Engineer": ["data engineer", "data engineering", "etl", "pipeline", "analytics engineer"],
  "Data Scientist": ["data scientist", "data science", "machine learning", "ml engineer", "forecasting"],
  "Product Analyst": ["product analyst", "product analytics", "analyst", "product"],
  "Business Analyst": ["business analyst", "business analytics", "analyst", "strategy", "operations"],
  "Risk Analyst": ["risk analyst", "risk", "credit"],
};

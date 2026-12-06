/**
 * Turns the raw research rows into what the product shows: only real startups
 * with founders on file and a 2026 round, one stage enum, amounts in ₹ Cr,
 * nine sectors and a one-line description. Pure functions, so the build script
 * and the tests share them.
 */

import type { Sector, StageBucket } from "@/types/startup";

export const USD_TO_INR = 88;

type Stage = StageBucket;

const SECTOR_FROM_RAW: Record<string, Sector> = {
  "AI Apps & B2B SaaS": "AI & SaaS",
  "AI Infrastructure": "AI & Deep Tech",
  FinTech: "Fintech & Insurance",
  Insurance: "Fintech & Insurance",
  "Health Tech": "Health",
  "Quick Commerce": "Quick Commerce",
  eCommerce: "Consumer Brands",
  Consumer: "Consumer Brands",
  "Consumer Apps & Gaming": "Consumer Apps & Gaming",
  Logistics: "Logistics & Mobility",
  "Climate & Industrial": "Climate & Industrial",
};

/** Companies whose raw sector was a poor fit. */
const SECTOR_OVERRIDE: Record<string, Sector> = {
  balwaan: "Climate & Industrial",
  factrika: "AI & SaaS",
  thirtysundays: "Consumer Apps & Gaming",
  houseofstudent: "Consumer Apps & Gaming",
  simpleenergy: "Logistics & Mobility",
  ultraviolette: "Logistics & Mobility",
  omegaseiki: "Logistics & Mobility",
  bucketlistt: "Consumer Apps & Gaming",
  maasi: "Consumer Apps & Gaming",
};

/** Not independent startups: product lines of larger listed companies. */
const NOT_STARTUPS = new Set(["bistro", "ownly"]);

export function sectorOf(id: string, raw: string): Sector {
  return SECTOR_OVERRIDE[id] ?? SECTOR_FROM_RAW[raw] ?? "AI & SaaS";
}

export function stageOf(raw: string): Stage {
  const s = raw.toLowerCase();
  if (s.includes("pre-seed") || s === "angel") return "Pre-Seed";
  if (s.includes("pre-series a") || s.includes("ahead of series a")) return "Pre-Series A";
  if (s.includes("pre-series b")) return "Series A";
  if (s.startsWith("seed")) return "Seed";
  if (/series a/.test(s)) return "Series A";
  if (/series b/.test(s)) return "Series B";
  if (/series [c-z]/.test(s)) return "Series C+";
  if (s.startsWith("growth") || s.startsWith("late stage")) return "Growth";
  if (s.startsWith("strategic")) return "Strategic";
  if (s.startsWith("debt") || s.startsWith("grant") || s.startsWith("bridge") || s.startsWith("equity and debt")) return "Other";
  return "Undisclosed";
}

/** Amount in ₹ crore, or null when the round size wasn't disclosed. Rupee figures win over converted dollars. */
export function amountInCr(raw: string): number | null {
  if (/valuation/i.test(raw)) return null;
  const inr = raw.match(/(?:₹|Rs\.?)\s*~?([\d.,]+)\s*Cr/i);
  if (inr) return Number(inr[1].replace(/,/g, ""));
  const usd = raw.match(/\$\s*([\d.,]+)\s*([MK])/i);
  if (usd) {
    const n = Number(usd[1].replace(/,/g, ""));
    const dollars = usd[2].toUpperCase() === "M" ? n * 1e6 : n * 1e3;
    return (dollars * USD_TO_INR) / 1e7;
  }
  return null;
}

export function formatCr(cr: number | null): string {
  if (cr === null) return "Undisclosed";
  const digits = cr >= 100 ? 0 : cr >= 10 ? 1 : 2;
  return `₹${Number(cr.toFixed(digits)).toLocaleString("en-IN")} Cr`;
}

/** Year of a "Mon YYYY" round date, or null if it isn't one. */
export function roundYear(date: string): number | null {
  const m = date.match(/^[A-Z][a-z]{2} (\d{4})$/);
  return m ? Number(m[1]) : null;
}

/** Hand-written one-liners for rows whose source text was a research note rather than a description. */
const DESCRIPTION: Record<string, string> = {
  peeko: "Quick commerce for baby care",
  riohealth: "Medicine quick commerce, ordered over WhatsApp",
  rivet: "Social networking app",
  dextr: "AI applications for businesses",
  credfix: "Fintech software for financial services",
  s1312: "Game development studio",
  desible: "AI applications for businesses",
  sunfox: "Portable ECG devices for clinics and homes",
  alive: "Local listings and discovery app",
  lumio: "Consumer electronics brand",
  gramiyaa: "Cold-pressed oils sold in stores and online",
  stockgro: "Social investing and learning app",
  seedsfincap: "Lending for small businesses",
  definedge: "Broking and trading platforms with no-code algo trading",
  ynos: "Startup data and fundraising analytics",
  oorjaa: "Mid- and last-mile logistics across 200+ cities",
  digitalpaani: "Software for water and wastewater management",
  myrx: "Telemedicine platform",
  dialflo: "AI applications for businesses",
  unveilrai: "Helps brands win leads from search engines and AI answers",
  demoverse: "Platform where consumers co-create products with brands",
  ecosys: "Hyperlocal services",
  solfoundry: "AI applications for businesses",
  vytalyou: "In-clinic care for lifestyle diseases",
  moneytruva: "Personal investment platform",
  keploy: "API testing for developers",
  ema: "Enterprise AI agents that automate business workflows",
  freehand: "AI applications for businesses",
  darwinbox: "HR software for large enterprises",
  pixxel: "Hyperspectral imaging satellites",
  arboreal: "Biomaterials-led manufacturing",
  yaanendriya: "IoT and hardware systems",
  suind: "Drones for agriculture and industry",
  bytexl: "AI skilling programmes run with colleges",
  kisah: "Direct-to-consumer apparel brand",
  edt: "Direct-to-consumer brand",
  betterhood: "Direct-to-consumer brand",
  uniqyou: "Direct-to-consumer fashion",
  refit: "Refurbished electronics",
  slayd: "Ecommerce enablement for brands",
  bangalorewatch: "Watch brand",
  truefan: "AI-personalised video for brand marketing",
  ultrahuman: "Health wearables",
  timbuckdo: "On-demand errands run by verified college students",
  quikapp: "Fleet tracking and supply-chain visibility",
  thirdwave: "Specialty coffee chain with 240+ cafés",
  recykal: "Marketplace linking brands, recyclers and waste collectors",
  dreamteam: "AI-native CRM that tracks commitments and pipeline risk",
  "matters-ai": "AI security engineer for sensitive enterprise data",
  aidenai: "Platform for building enterprise AI agents",
  onestack: "Digital banking stack for cooperative banks",
  finnable: "Paperless personal loans and loans against property",
  "two-point-o": "Financing for commercial solar, batteries and efficiency upgrades",
  "style-union": "Omnichannel fashion brand with about 200 stores",
  eloelo: "Mobile entertainment with an AI production engine",
  greenjoules: "Turns farm residue into renewable diesel",
  "clinics-on-cloud": "Health ATM kiosks for micro-clinics",
  manicule: "Developer relations for AI agents",
  bucketlistt: "Marketplace for adventure activities",
  chosen: "Dermatologist-led skincare for Indian skin",
  vidyakul: "State-board courses for classes 9–12 in Hindi and Gujarati",
  froncort: "AI disease surveillance and regulatory tech",
  olyv: "Personal loans for underserved Indians",
  "soket-ai": "Sovereign foundation models institutions can run themselves",
  "humyn-labs": "Real-world data and evaluation for robotics AI",
  countai: "AI defect inspection for textile factories",
  arborum: "World models for power grids and telecom networks",
  "finny-club": "Personal CFO app for salaried families",
  cent: "Whole-body preventive health scans",
  revrag: "Multilingual AI relationship managers for banks and lenders",
  lawvek: "AI that files and chases consumer refund claims",
  byteask: "AI coding agents for C and C++ developers",
  zaperon: "Unified cybersecurity for identity, data and AI",
  ionage: "Software infrastructure for EV charging",
  arc: "Handheld gaming devices",
  balwaan: "Agricultural machinery maker",
  onya: "Lab-grown diamond jewellery",
  playblue: "Multi-brand sports retail",
  misteo: "Hyperlocal weather and climate-risk forecasts",
  morsa: "AI operations assistant for factories",
  "hundo-pizza": "Delivery-first Neapolitan pizza brand",
  "qb-men": "Printed menswear",
  "green-aero": "Jet engines and avionics for drones and aircraft",
  "cosine-robots": "All-in-one robot actuators",
  altm: "Specialty chemicals from agricultural residue",
  "boba-bhai": "Bubble tea and burger chain",
  live2: "Social listening and influencer platform for brands",
  troovy: "Healthy snacks brand",
  "ace-blend": "Dietary supplements brand",
  xebo: "Feedback analytics for customers and employees",
  vegapay: "Credit-on-UPI and card infrastructure for banks",
  "powerup-money": "Mutual fund advice and rebalancing app",
  cosmoserve: "Robotic systems to clear orbital debris",
  ottonomy: "Autonomous delivery robots",
  "dispatch-network": "Last-mile delivery fleet",
  cellegant: "Fuel-cell power systems",
  metasports: "Mobile cricket strategy games",
  "bcc-media": "Content studio for brands and founders",
  henfruit: "Traceable branded eggs",
  "august-ai": "AI health assistant that reads lab reports",
  nepra: "Dry-waste recycling and EPR services",
  disseqt: "Monitoring and validation for enterprise AI",
  vituscare: "Dialysis units run with partner hospitals",
  lemonpeel: "AI video production for enterprises",
  "ember-cookware": "Italian-made cookware",
  biostack: "Training data for healthcare AI",
  tradl: "AI market intelligence for active traders",
  "lets-game-now": "Esports tournaments and gaming community",
  venttup: "Contract manufacturing for energy, EV and defence parts",
  zorit: "B2B wholesale ordering",
  qwikbuild: "AI-built custom business apps",
  manastu: "Green satellite propulsion",
  "nova-spectral": "Quantum-dot spectral image sensors",
  coratia: "Underwater robots for defence and industry",
  dubdub: "Swipe-based trivia and puzzle app",
  replyall: "Athleisure in technical fabrics",
  maasi: "Verified nanny and caregiver placement",
  copperpilot: "AI assistant for PCB design",
  paraayan: "Devotional and puja products",
  "island-beauty": "Barrier-first skincare",
  qiroko: "Everyday jewellery and accessories",
  "viridian-ingni": "Magnet-free motors for e-rickshaws",
  logixair: "Drone cargo network",
  "lakshya-aerotech": "Physical-AI and aerospace systems",
  "suk-m": "Thorium micro modular reactors",
  "cyran-ai": "Edge-AI semiconductor hardware",
  "o-health": "Voice AI that writes clinical notes",
  hyeglo: "Skincare-first makeup",
  "inde-wild": "Ayurveda-inspired hair and skincare",
  utsav: "Devotional services and temple network",
  navana: "Voice AI for banks and insurers",
  yolearn: "Voice-first AI tutor in 22 languages",
  superliving: "Preventive-health app for smaller cities",
  zomint: "Wealth management app",
  vaaree: "Home décor marketplace",
  lightfury: "Mobile cricket game",
  wippi: "Screen-free voice AI for kids",
  hulp: "Household concierge, AI plus people",
  satsure: "Satellite analytics for banks, insurers and utilities",
};

/** Strips research notes like "(Inc42: …)" or trailing cities, and caps the line. */
export function describe(id: string, raw: string): string {
  if (DESCRIPTION[id]) return DESCRIPTION[id];
  let s = raw
    .replace(/\s*\((?:Inc42|the |reports|parent)[^)]*\)/gi, "")
    .replace(/,\s*(Bengaluru|Mumbai|Dehradun|Tier 2\/3)$/i, "")
    .trim();
  s = s.charAt(0).toUpperCase() + s.slice(1);
  return s.replace(/\.$/, "");
}

export type RawCompany = {
  id: string;
  sector: string;
  stageRaw: string;
  raise: string;
  roundDate: string;
  product: string;
  researchStatus: string;
};

/** Whether a raw row belongs in the product at all. */
export function isListed(c: RawCompany): boolean {
  if (c.researchStatus !== "researched") return false;
  if (NOT_STARTUPS.has(c.id)) return false;
  const year = roundYear(c.roundDate);
  return year !== null && year >= 2026;
}

export function cleanCompany<T extends RawCompany>(c: T) {
  const cr = amountInCr(c.raise);
  const stage = stageOf(c.stageRaw);
  return {
    ...c,
    sector: sectorOf(c.id, c.sector),
    stage,
    stageRaw: stage,
    raise: formatCr(cr),
    product: describe(c.id, c.product),
  };
}

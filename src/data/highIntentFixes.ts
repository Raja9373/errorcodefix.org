import rawData from './highIntentFixes.json';

export interface CompatibleReference {
  code: string;
  label: string;
}

export interface ErrorCodeTableRow {
  code: string;
  alert: string;
  appliesTo: string;
  cause: string;
  diyFix: string;
}

export interface FaqEntry {
  q: string;
  a: string;
}

export interface HighIntentErrorGuide {
  id: string;
  slug: string;
  canonicalUrl: string;
  lang: string;
  brand: string;
  group: string;
  department: string;
  model: string;
  code: string;
  meaning: string;
  metaTitle: string;
  metaDescription: string;
  lastUpdated: string;
  officialSource: string;
  intro: string;
  errorCodesTable: ErrorCodeTableRow[];
  causes: string[];
  steps: string[];
  resetProcedure: string;
  whenToCallTech: string[];
  avoidTips: string[];
  faqs: FaqEntry[];
  compatibleModels: CompatibleReference[];
  partAsinCodes: CompatibleReference[];
  searchKeywords: string[];
  categoryHubs: string[];
}

export interface DanishApplianceHubData {
  slug: string;
  canonicalUrl: string;
  lang: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  codesTable: Array<{
    code: string;
    appliance: string;
    meaning: string;
    fix: string;
  }>;
  steps: string[];
  faqs: FaqEntry[];
  compatibleModels: CompatibleReference[];
  partAsinCodes: CompatibleReference[];
}

export interface HighIntentDataset {
  guides: Record<string, HighIntentErrorGuide>;
  danishApplianceHub: DanishApplianceHubData;
  globalAsinReferences: CompatibleReference[];
}

export const HIGH_INTENT_DATASET: HighIntentDataset = rawData as HighIntentDataset;

export const HIGH_INTENT_GUIDES: HighIntentErrorGuide[] = Object.values(
  HIGH_INTENT_DATASET.guides,
);

export const DANISH_APPLIANCE_HUB: DanishApplianceHubData =
  HIGH_INTENT_DATASET.danishApplianceHub;

export function findHighIntentGuideByPath(pathname: string): HighIntentErrorGuide | null {
  const norm = '/' + String(pathname || '').trim().toLowerCase().replace(/^\/+/, '').replace(/\/+$/, '');
  return HIGH_INTENT_DATASET.guides[norm] || null;
}

export function findHighIntentGuideByModelOrAsin(query: string): HighIntentErrorGuide | null {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return null;
  for (const guide of HIGH_INTENT_GUIDES) {
    if (guide.searchKeywords.some((k) => k.toLowerCase().includes(q) || q.includes(k.toLowerCase()))) {
      return guide;
    }
    if (guide.compatibleModels.some((m) => m.code.toLowerCase().includes(q))) {
      return guide;
    }
    if (guide.partAsinCodes.some((p) => p.code.toLowerCase().includes(q))) {
      return guide;
    }
  }
  return null;
}

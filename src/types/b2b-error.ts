export type B2BSeverity = "Critical" | "High" | "Medium" | "Low";

export type B2BCategory =
  | "Accounting & Finance"
  | "E-Commerce"
  | "Automation & CRM"
  | "Spreadsheets & BI"
  | "Cloud & Payment Gateways";

export interface B2BFixStep {
  stepNumber: number;
  title: string;
  details: string;
  commandOrSnippet?: string;
  language?: string;
  step?: number;
  instruction?: string;
  codeSnippet?: string;
}

export interface B2BFAQ {
  question: string;
  answer: string;
}

export interface B2BErrorEntry {
  slug: string;
  platform: string; // e.g. "quickbooks"
  errorCode: string; // e.g. "Error -6000, -83"
  title: string;
  metaTitle: string; // under 60 chars
  metaDescription: string; // under 155 chars
  severity: B2BSeverity;
  affectedVersions: string[];
  rawErrorSignature: string; // exact copy-pasteable error log/message
  rootCause: string;
  quickFixSummary: string;
  fixSteps: B2BFixStep[];
  preventionTips: string[];
  faqs: B2BFAQ[];
  relatedSlugs: string[];
  lastUpdated: string; // ISO date
}

export interface B2BPlatform {
  id: string; // e.g. "quickbooks"
  name: string; // e.g. "QuickBooks"
  category: B2BCategory;
  description: string;
  active: boolean; // Mark true only if at least 1 published error JSON exists
  icon?: string;
  badge?: string;
  docsUrl?: string;
}

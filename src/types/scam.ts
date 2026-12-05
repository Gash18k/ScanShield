export type RiskVerdict = 'Safe' | 'Suspicious' | 'High Risk';

export type ScanType = 'message' | 'url' | 'pdf' | 'image';

export type MessageContext =
  | 'general'
  | 'bank'
  | 'courier'
  | 'job'
  | 'digital_arrest';

export type NavSection =
  | 'dashboard'
  | 'scanner'
  | 'link-checker'
  | 'pdf-scanner'
  | 'image-scanner'
  | 'history'
  | 'safety-guide'
  | 'emergency';

export interface UrlInspection {
  originalUrl: string;
  normalizedUrl: string;
  validSyntax: boolean;
  protocol: string;
  hostname: string;
  tld: string;
  usesHttps: boolean;
  isIpAddress: boolean;
  isShortener: boolean;
  hasSuspiciousTld: boolean;
  hasAtSymbol: boolean;
  hasPunycode: boolean;
  excessiveSubdomainsOrHyphens: boolean;
  impersonationKeywords: string[];
  indicators: string[];
  heuristicScore: number;
}

export interface MessageSignals {
  detectedUrls: string[];
  urlInspections: UrlInspection[];
  indicators: string[];
  matchedCategories: string[];
  heuristicScore: number;
}

export interface ScanReport {
  id: string;
  type: ScanType;
  input: string;
  context?: MessageContext | 'pdf' | 'image';
  verdict: RiskVerdict;
  riskScore: number;
  scamCategory: string;
  summary: string;
  warningSigns: string[];
  recommendedActions: string[];
  scamShieldAdvice: string;
  urlInspection?: UrlInspection;
  detectedUrls?: string[];
  createdAt: string;
}

export interface ScamPreset {
  id: string;
  label: string;
  category: string;
  context: MessageContext;
  content: string;
  expectedTone: RiskVerdict;
}

export interface UrlPreset {
  id: string;
  label: string;
  url: string;
  note: string;
}

export interface SafetyGuideItem {
  id: string;
  title: string;
  audience: 'Elderly Users' | 'Students & Job Seekers' | 'Banking & UPI';
  threatType: string;
  summary: string;
  exampleLine: string;
  redFlags: string[];
  howToStaySafe: string[];
}

export interface CustomAuthUser {
  uid: string;
  displayName: string;
  identifier: string;
  identifierType: 'email' | 'mobile';
}

export interface CustomAuthSession {
  token: string;
  user: CustomAuthUser;
}

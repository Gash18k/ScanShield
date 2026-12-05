import type {
  MessageSignals,
  RiskVerdict,
  ScanReport,
  ScanType,
  UrlInspection,
} from '../types/scam';

const SUSPICIOUS_TLDS = new Set([
  'xyz',
  'top',
  'click',
  'loan',
  'buzz',
  'work',
  'icu',
  'gq',
  'tk',
  'cf',
  'ml',
  'ga',
  'vip',
  'club',
  'info',
  'online',
  'site',
]);

const URL_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'cutt.ly',
  'rb.gy',
  'ow.ly',
  'is.gd',
  'shorturl.at',
  'tiny.cc',
]);

const BRAND_AND_TRAP_KEYWORDS = [
  'kyc',
  'verify',
  'verification',
  'update',
  'login',
  'secure',
  'reward',
  'cashback',
  'claim',
  'hdfc',
  'sbi',
  'icici',
  'axis',
  'paytm',
  'phonepe',
  'gpay',
  'indiapost',
  'fedex',
  'dhl',
  'customs',
  'aadhaar',
  'pan-update',
  'amazon-job',
];

const OFFICIAL_KNOWN_DOMAINS = new Set([
  'sbi.co.in',
  'onlinesbi.sbi',
  'hdfcbank.com',
  'icicibank.com',
  'axisbank.com',
  'indiapost.gov.in',
  'cybercrime.gov.in',
  'rbi.org.in',
  'bescom.co.in',
  'amazon.in',
  'amazon.com',
  'google.com',
]);

export function normalizeRiskScore(score: number): number {
  if (!Number.isFinite(score)) return 50;
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function verdictFromScore(score: number): RiskVerdict {
  const normalized = normalizeRiskScore(score);
  if (normalized >= 70) return 'High Risk';
  if (normalized >= 35) return 'Suspicious';
  return 'Safe';
}

export function extractUrlsFromText(text: string): string[] {
  const regex = /(?:https?:\/\/|www\.)[^\s<>"{}|\\^`[\]]+/gi;
  const matches = text.match(regex) ?? [];
  const cleaned = matches.map((m) => m.replace(/[),.!?;:'"]+$/, ''));
  return Array.from(new Set(cleaned));
}

function isOfficialDomainOrSubdomain(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  for (const official of OFFICIAL_KNOWN_DOMAINS) {
    if (lower === official || lower.endsWith(`.${official}`)) {
      return true;
    }
  }
  return false;
}

export function inspectUrlStructure(rawUrl: string): UrlInspection {
  const trimmed = rawUrl.trim();
  const hasExplicitScheme = /^https?:\/\//i.test(trimmed);
  const candidate = hasExplicitScheme ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    const hostname = parsed.hostname.toLowerCase();
    const parts = hostname.split('.').filter(Boolean);
    const tld = parts.length >= 2 ? parts[parts.length - 1] : '';

    if (parts.length < 2 && !/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
      throw new Error('Incomplete hostname');
    }

    const usesHttps = hasExplicitScheme ? parsed.protocol === 'https:' : false;
    const isIpAddress = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
    const isShortener = URL_SHORTENERS.has(hostname);
    const hasSuspiciousTld = SUSPICIOUS_TLDS.has(tld);
    const hasAtSymbol = trimmed.includes('@');
    const hasPunycode = hostname.includes('xn--');
    const hyphenCount = (hostname.match(/-/g) ?? []).length;
    const excessiveSubdomainsOrHyphens = parts.length >= 4 || hyphenCount >= 2;
    const isKnownOfficial = isOfficialDomainOrSubdomain(hostname);

    const impersonationKeywords = isKnownOfficial
      ? []
      : BRAND_AND_TRAP_KEYWORDS.filter((kw) =>
          `${hostname}${parsed.pathname}`.toLowerCase().includes(kw),
        );

    const indicators: string[] = [];
    let score = 8;

    if (hasExplicitScheme && !usesHttps) {
      indicators.push('Uses unencrypted HTTP instead of HTTPS');
      score += 22;
    } else if (!hasExplicitScheme) {
      indicators.push('No explicit HTTPS protocol provided');
      score += 8;
    }

    if (isIpAddress) {
      indicators.push('Uses a raw IP address instead of a verified domain name');
      score += 42;
    }
    if (hasAtSymbol) {
      indicators.push('Contains "@" character, which can disguise the real destination');
      score += 35;
    }
    if (hasPunycode) {
      indicators.push('Uses Punycode ("xn--") characters that may mimic another brand');
      score += 30;
    }
    if (isShortener) {
      indicators.push('Uses a link shortener that hides the true destination website');
      score += 26;
    }
    if (hasSuspiciousTld) {
      indicators.push(`Uses high-risk domain extension (.${tld}) commonly abused in phishing`);
      score += 28;
    }
    if (excessiveSubdomainsOrHyphens && !isKnownOfficial) {
      indicators.push('Contains unusual hyphens or extra subdomains often seen in lookalike links');
      score += 18;
    }
    if (impersonationKeywords.length > 0) {
      indicators.push(
        `Contains sensitive trust/action keywords (${impersonationKeywords.slice(0, 3).join(', ')}) on an unverified domain`,
      );
      score += 30;
    }
    if (isKnownOfficial && usesHttps) {
      indicators.push('Matches a recognized official domain format over HTTPS');
      score = 6;
    }

    return {
      originalUrl: trimmed,
      normalizedUrl: parsed.toString(),
      validSyntax: true,
      protocol: hasExplicitScheme ? parsed.protocol.replace(':', '') : 'unspecified',
      hostname,
      tld,
      usesHttps,
      isIpAddress,
      isShortener,
      hasSuspiciousTld,
      hasAtSymbol,
      hasPunycode,
      excessiveSubdomainsOrHyphens,
      impersonationKeywords,
      indicators,
      heuristicScore: normalizeRiskScore(score),
    };
  } catch {
    return {
      originalUrl: trimmed,
      normalizedUrl: trimmed,
      validSyntax: false,
      protocol: 'invalid',
      hostname: '',
      tld: '',
      usesHttps: false,
      isIpAddress: false,
      isShortener: false,
      hasSuspiciousTld: false,
      hasAtSymbol: trimmed.includes('@'),
      hasPunycode: false,
      excessiveSubdomainsOrHyphens: false,
      impersonationKeywords: [],
      indicators: ['Malformed or incomplete URL format'],
      heuristicScore: 55,
    };
  }
}

export function extractMessageSignals(text: string): MessageSignals {
  const lower = text.toLowerCase();
  const detectedUrls = extractUrlsFromText(text);
  const urlInspections = detectedUrls.map((u) => inspectUrlStructure(u));

  const indicators: string[] = [];
  const matchedCategories: string[] = [];
  let score = 5;

  const urgencyPatterns =
    /(immediately|urgent|within \d+ hours?|today|last warning|expire|suspended|blocked|freeze|frozen)/i;
  if (urgencyPatterns.test(text)) {
    indicators.push('Creates artificial urgency or threatens account/service suspension');
    score += 24;
  }

  const kycBankPatterns =
    /(kyc|pan card|aadhaar|bank account|netbanking|upi pin|debit card|credit card|cvv|otp)/i;
  if (kycBankPatterns.test(text)) {
    indicators.push('References sensitive banking, KYC, OTP, or identity verification');
    matchedCategories.push('Bank / KYC');
    score += 24;
  }

  const credentialAskPatterns = /(share.*otp|enter.*pin|complete.*kyc|update.*pan|verify.*account)/i;
  if (credentialAskPatterns.test(text)) {
    indicators.push('Asks you to verify details or take immediate account action');
    score += 20;
  }

  const digitalArrestPatterns =
    /(digital arrest|cbi|ncb|enforcement directorate|cyber crime|police notice|arrest warrant|money laundering|customs seizure|trai)/i;
  if (digitalArrestPatterns.test(text)) {
    indicators.push('Claims law enforcement, customs, or "digital arrest" legal threats');
    matchedCategories.push('Digital Arrest / Impersonation');
    score += 36;
  }

  const jobDepositPatterns =
    /(work[- ]from[- ]home|earn .*\/day|liking videos|part[- ]time job|refundable deposit|registration fee|selected for .*job|telegram task)/i;
  if (jobDepositPatterns.test(text)) {
    indicators.push('Promises unusually high easy earnings or asks for an upfront fee/deposit');
    matchedCategories.push('Fake Job / Task');
    score += 32;
  }

  const courierPatterns =
    /(parcel|courier|india post|fedex|dhl|customs fee|re-?delivery fee|incomplete address)/i;
  if (courierPatterns.test(text)) {
    indicators.push('Mentions held parcel/courier delivery requiring immediate payment or link click');
    matchedCategories.push('Courier / Delivery');
    score += 25;
  }

  if (detectedUrls.length > 0) {
    const maxUrlScore = Math.max(...urlInspections.map((u) => u.heuristicScore));
    if (maxUrlScore >= 45) {
      indicators.push('Includes a suspicious external link on an unverified domain');
      score += 26;
    } else if (maxUrlScore >= 25) {
      indicators.push('Includes an external link that requires caution before opening');
      score += 12;
    }
  }

  // Safe official payment guidance lowers false positives when no suspicious links or urgency exist
  if (
    /official .*app|official .*portal|pay anytime/i.test(lower) &&
    detectedUrls.length === 0 &&
    !urgencyPatterns.test(text)
  ) {
    score = Math.min(score, 15);
  }

  return {
    detectedUrls,
    urlInspections,
    indicators,
    matchedCategories: Array.from(new Set(matchedCategories)),
    heuristicScore: normalizeRiskScore(score),
  };
}

export function validateScanInput(
  input: string,
  mode: ScanType,
): { valid: boolean; error?: string; normalized: string } {
  const normalized = input.trim();
  if (!normalized) {
    return {
      valid: false,
      error:
        mode === 'url'
          ? 'Please enter a website link (URL) to check.'
          : 'Please paste a suspicious message, offer, or link to analyze.',
      normalized: '',
    };
  }

  if (mode === 'message' && normalized.length < 10) {
    return {
      valid: false,
      error: 'Please enter at least 10 characters so ScamShield AI has enough context to analyze.',
      normalized,
    };
  }

  if (mode === 'url') {
    if (/\s/.test(normalized)) {
      return {
        valid: false,
        error: 'Links cannot contain spaces. Paste a single URL such as https://example.com.',
        normalized,
      };
    }
    const inspection = inspectUrlStructure(normalized);
    if (!inspection.validSyntax) {
      return {
        valid: false,
        error: 'Please enter a valid web address (for example: http://example-verify.xyz).',
        normalized,
      };
    }
  }

  return { valid: true, normalized };
}

export function filterScanHistory(
  entries: ScanReport[],
  query: string,
  filter: 'All' | RiskVerdict,
): ScanReport[] {
  const q = query.trim().toLowerCase();
  return entries.filter((item) => {
    const matchesVerdict = filter === 'All' || item.verdict === filter;
    if (!matchesVerdict) return false;
    if (!q) return true;
    return (
      item.input.toLowerCase().includes(q) ||
      item.scamCategory.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q)
    );
  });
}

export function sanitizeScanPayload(report: ScanReport, uid: string) {
  const safeId = (report.id || `scan-${Date.now()}`)
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 128);
  const safeOwnerId = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const safeScore = normalizeRiskScore(report.riskScore);
  const safeVerdict: RiskVerdict =
    report.verdict === 'Safe' ||
    report.verdict === 'Suspicious' ||
    report.verdict === 'High Risk'
      ? report.verdict
      : verdictFromScore(safeScore);

  const clampList = (items: string[] | undefined) =>
    (Array.isArray(items) ? items : [])
      .map((s) => String(s).trim().slice(0, 300))
      .filter(Boolean)
      .slice(0, 10);

  const safeType: ScanType =
    report.type === 'url' || report.type === 'pdf' || report.type === 'image'
      ? report.type
      : 'message';

  return {
    id: safeId || `scan-${Date.now()}`,
    ownerId: safeOwnerId,
    type: safeType,
    input: (report.input || '').trim().slice(0, 5000) || 'Empty input',
    context: (report.context || '').trim().slice(0, 40) || 'general',
    verdict: safeVerdict,
    riskScore: safeScore,
    scamCategory: (report.scamCategory || '').trim().slice(0, 120) || 'Scan Report',
    summary: (report.summary || '').trim().slice(0, 1000) || 'Risk assessment complete.',
    warningSigns: clampList(report.warningSigns),
    recommendedActions: clampList(report.recommendedActions),
    scamShieldAdvice:
      (report.scamShieldAdvice || '').trim().slice(0, 500) ||
      'Verify via official channels.',
  };
}


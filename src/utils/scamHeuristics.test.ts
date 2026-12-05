import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractMessageSignals,
  extractUrlsFromText,
  filterScanHistory,
  inspectUrlStructure,
  normalizeRiskScore,
  sanitizeScanPayload,
  validateScanInput,
  verdictFromScore,
} from './scamHeuristics';
import type { ScanReport } from '../types/scam';

test('extractUrlsFromText extracts unique cleaned URLs from message text', () => {
  const msg =
    'Your KYC failed. Visit http://hdfc-kyc-verify-now.xyz/login, or check http://hdfc-kyc-verify-now.xyz/login!';
  const urls = extractUrlsFromText(msg);
  assert.deepEqual(urls, ['http://hdfc-kyc-verify-now.xyz/login']);
});

test('inspectUrlStructure flags HTTP, suspicious TLD, hyphens, and brand keywords', () => {
  const result = inspectUrlStructure('http://hdfc-kyc-verify-now.xyz/login');
  assert.equal(result.validSyntax, true);
  assert.equal(result.usesHttps, false);
  assert.equal(result.hasSuspiciousTld, true);
  assert.equal(result.excessiveSubdomainsOrHyphens, true);
  assert.ok(result.impersonationKeywords.includes('hdfc'));
  assert.ok(result.impersonationKeywords.includes('kyc'));
  assert.ok(result.heuristicScore >= 70);
});

test('inspectUrlStructure recognizes official HTTPS bank domain as low heuristic risk', () => {
  const result = inspectUrlStructure('https://www.hdfcbank.com');
  assert.equal(result.validSyntax, true);
  assert.equal(result.usesHttps, true);
  assert.equal(result.hasSuspiciousTld, false);
  assert.ok(result.heuristicScore < 25);
});

test('extractMessageSignals detects digital arrest and bank KYC scam cues', () => {
  const kycSignals = extractMessageSignals(
    'Your bank account will be blocked today. Complete your KYC immediately using http://sbi-kyc.xyz',
  );
  assert.ok(kycSignals.matchedCategories.includes('Bank / KYC'));
  assert.ok(kycSignals.heuristicScore >= 70);

  const arrestSignals = extractMessageSignals(
    'URGENT CBI CYBER CRIME NOTICE: Join video call immediately or digital arrest warrant will be issued.',
  );
  assert.ok(arrestSignals.matchedCategories.includes('Digital Arrest / Impersonation'));
  assert.ok(arrestSignals.heuristicScore >= 55);
});

test('normalizeRiskScore and verdictFromScore clamp and map thresholds accurately', () => {
  assert.equal(normalizeRiskScore(120), 100);
  assert.equal(normalizeRiskScore(-10), 0);
  assert.equal(verdictFromScore(92), 'High Risk');
  assert.equal(verdictFromScore(52), 'Suspicious');
  assert.equal(verdictFromScore(14), 'Safe');
});

test('validateScanInput enforces non-empty and valid URL checks', () => {
  assert.equal(validateScanInput('   ', 'message').valid, false);
  assert.equal(validateScanInput('hi', 'message').valid, false);
  assert.equal(validateScanInput('not a valid url', 'url').valid, false);
  assert.equal(validateScanInput('https://example.com/test', 'url').valid, true);
});

test('filterScanHistory filters by verdict and search query', () => {
  const items: ScanReport[] = [
    {
      id: '1',
      type: 'message',
      input: 'Your bank account will be blocked today. Complete KYC.',
      verdict: 'High Risk',
      riskScore: 92,
      scamCategory: 'Bank / KYC Phishing',
      summary: 'Urgent bank suspension threat.',
      warningSigns: ['Urgency'],
      recommendedActions: ['Do not click'],
      scamShieldAdvice: 'Verify via official app.',
      createdAt: '2026-12-04T10:00:00Z',
    },
    {
      id: '2',
      type: 'url',
      input: 'https://www.onlinesbi.sbi',
      verdict: 'Safe',
      riskScore: 6,
      scamCategory: 'Official Domain',
      summary: 'Official SBI banking portal.',
      warningSigns: [],
      recommendedActions: ['Check browser padlock'],
      scamShieldAdvice: 'Looks consistent with official domain.',
      createdAt: '2026-12-04T09:00:00Z',
    },
  ];

  assert.equal(filterScanHistory(items, '', 'All').length, 2);
  assert.equal(filterScanHistory(items, 'kyc', 'High Risk').length, 1);
  assert.equal(filterScanHistory(items, 'kyc', 'Safe').length, 0);
});

test('sanitizeScanPayload enforces blueprint bounds and ID sanitization', () => {
  const dirty: ScanReport = {
    id: 'scan/with invalid spaces!@#',
    type: 'message',
    input: 'a'.repeat(6000),
    context: 'bank',
    verdict: 'High Risk',
    riskScore: 150,
    scamCategory: 'Bank Phishing',
    summary: 'Urgent threat.',
    warningSigns: Array.from({ length: 15 }, (_, i) => `Warning ${i}`),
    recommendedActions: ['Act safely'],
    scamShieldAdvice: 'Verify first.',
    createdAt: '2026-12-04T10:00:00Z',
  };

  const sanitized = sanitizeScanPayload(dirty, 'user-123');
  assert.match(sanitized.id, /^[a-zA-Z0-9_-]+$/);
  assert.equal(sanitized.ownerId, 'user-123');
  assert.equal(sanitized.input.length, 5000);
  assert.equal(sanitized.riskScore, 100);
  assert.equal(sanitized.warningSigns.length, 10);
});


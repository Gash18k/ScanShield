import test from 'node:test';
import assert from 'node:assert/strict';
import type { ScanReport } from '../types/scam';
import {
  buildTrendPoints,
  computeDashboardMetrics,
  filterDashboardScans,
} from './dashboardMetrics';

function makeScan(overrides: Partial<ScanReport> = {}): ScanReport {
  return {
    id: 'scan-1',
    type: 'message',
    input: 'Test message',
    verdict: 'Safe',
    riskScore: 10,
    scamCategory: 'Legitimate Notice',
    summary: 'Safe message',
    warningSigns: [],
    recommendedActions: ['No action needed'],
    scamShieldAdvice: 'Looks safe',
    createdAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

test('computeDashboardMetrics handles empty history cleanly', () => {
  const metrics = computeDashboardMetrics([]);
  assert.equal(metrics.total, 0);
  assert.equal(metrics.highRisk, 0);
  assert.equal(metrics.suspicious, 0);
  assert.equal(metrics.safe, 0);
  assert.equal(metrics.averageScore, 0);
});

test('computeDashboardMetrics computes counts and percentages accurately', () => {
  const metrics = computeDashboardMetrics([
    makeScan({ id: '1', verdict: 'High Risk', riskScore: 90 }),
    makeScan({ id: '2', verdict: 'High Risk', riskScore: 80 }),
    makeScan({ id: '3', verdict: 'Suspicious', riskScore: 50 }),
    makeScan({ id: '4', verdict: 'Safe', riskScore: 12 }),
  ]);

  assert.equal(metrics.total, 4);
  assert.equal(metrics.highRisk, 2);
  assert.equal(metrics.suspicious, 1);
  assert.equal(metrics.safe, 1);
  assert.equal(metrics.averageScore, 58);
  assert.equal(metrics.highPct, 50);
  assert.equal(metrics.suspiciousPct, 25);
  assert.equal(metrics.safePct, 25);
});

test('buildTrendPoints reverses newest-first scans into chronological order', () => {
  const points = buildTrendPoints([
    makeScan({ id: 'newest', riskScore: 88, createdAt: '2026-12-03T10:00:00.000Z' }),
    makeScan({ id: 'older', riskScore: 22, createdAt: '2026-12-01T10:00:00.000Z' }),
  ]);

  assert.equal(points.length, 2);
  assert.equal(points[0].id, 'older');
  assert.equal(points[0].score, 22);
  assert.equal(points[1].id, 'newest');
  assert.equal(points[1].score, 88);
});

test('filterDashboardScans filters by search query and verdict', () => {
  const scans = [
    makeScan({ id: '1', verdict: 'High Risk', scamCategory: 'KYC Phishing', input: 'hdfc.xyz' }),
    makeScan({ id: '2', verdict: 'Safe', scamCategory: 'Official Alert', input: 'statement ready' }),
  ];

  assert.equal(filterDashboardScans(scans, 'hdfc').length, 1);
  assert.equal(filterDashboardScans(scans, '', 'Safe').length, 1);
  assert.equal(filterDashboardScans(scans, 'kyc', 'Safe').length, 0);
});

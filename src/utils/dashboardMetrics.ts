import type { RiskVerdict, ScanReport, ScanType } from '../types/scam';

export interface DashboardMetrics {
  total: number;
  highRisk: number;
  suspicious: number;
  safe: number;
  averageScore: number;
  highPct: number;
  suspiciousPct: number;
  safePct: number;
}

export interface TrendPoint {
  id: string;
  label: string;
  score: number;
  verdict: RiskVerdict;
  type: ScanType;
}

export function computeDashboardMetrics(scans: ScanReport[]): DashboardMetrics {
  const total = scans.length;
  if (total === 0) {
    return {
      total: 0,
      highRisk: 0,
      suspicious: 0,
      safe: 0,
      averageScore: 0,
      highPct: 0,
      suspiciousPct: 0,
      safePct: 0,
    };
  }

  let highRisk = 0;
  let suspicious = 0;
  let safe = 0;
  let scoreSum = 0;

  for (const scan of scans) {
    scoreSum += Number.isFinite(scan.riskScore) ? scan.riskScore : 0;
    if (scan.verdict === 'High Risk') highRisk += 1;
    else if (scan.verdict === 'Suspicious') suspicious += 1;
    else safe += 1;
  }

  const highPct = Math.round((highRisk / total) * 100);
  const suspiciousPct = Math.round((suspicious / total) * 100);
  const safePct = Math.max(0, 100 - highPct - suspiciousPct);

  return {
    total,
    highRisk,
    suspicious,
    safe,
    averageScore: Math.round(scoreSum / total),
    highPct,
    suspiciousPct,
    safePct,
  };
}

export function buildTrendPoints(
  scans: ScanReport[],
  maxPoints = 10,
): TrendPoint[] {
  if (scans.length === 0) return [];
  const chronological = [...scans]
    .slice(0, Math.max(1, maxPoints))
    .reverse();

  return chronological.map((scan, idx) => {
    let label = `#${idx + 1}`;
    try {
      const dt = new Date(scan.createdAt);
      if (!Number.isNaN(dt.getTime())) {
        label = dt.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        });
      }
    } catch {
      label = `#${idx + 1}`;
    }

    return {
      id: scan.id,
      label,
      score: Math.max(0, Math.min(100, Math.round(scan.riskScore))),
      verdict: scan.verdict,
      type: scan.type,
    };
  });
}

export function filterDashboardScans(
  scans: ScanReport[],
  searchQuery: string,
  verdictFilter: 'All' | RiskVerdict = 'All',
): ScanReport[] {
  const q = searchQuery.trim().toLowerCase();
  return scans.filter((item) => {
    if (verdictFilter !== 'All' && item.verdict !== verdictFilter) {
      return false;
    }
    if (!q) return true;
    return (
      item.input.toLowerCase().includes(q) ||
      item.scamCategory.toLowerCase().includes(q) ||
      item.verdict.toLowerCase().includes(q) ||
      item.type.toLowerCase().includes(q)
    );
  });
}

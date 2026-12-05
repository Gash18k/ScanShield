import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  FileText,
  Image as ImageIcon,
  Link2,
  Loader2,
  MessageSquareWarning,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import type {
  MessageContext,
  NavSection,
  RiskVerdict,
  ScanReport,
  ScanType,
} from '../types/scam';
import {
  buildTrendPoints,
  computeDashboardMetrics,
  filterDashboardScans,
} from '../utils/dashboardMetrics';
import { RiskReportCard, getVerdictStyle } from './RiskReportCard';

const SCAN_TYPE_LABELS: Record<ScanType, string> = {
  message: 'Message',
  url: 'URL Link',
  pdf: 'PDF Doc',
  image: 'Image',
};

interface DashboardViewProps {
  recentScans: ScanReport[];
  searchQuery: string;
  onAnalyzeMessage: (message: string, context?: MessageContext) => Promise<ScanReport>;
  onNavigate: (section: NavSection) => void;
  onSelectHistoryItem: (report: ScanReport) => void;
}

function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'Today';
  }
}

export function DashboardView({
  recentScans,
  searchQuery,
  onAnalyzeMessage,
  onNavigate,
  onSelectHistoryItem,
}: DashboardViewProps) {
  const [inputText, setInputText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [latestReport, setLatestReport] = useState<ScanReport | null>(null);

  const [trendWindow, setTrendWindow] = useState<7 | 14>(7);
  const [tableVerdictFilter, setTableVerdictFilter] = useState<'All' | RiskVerdict>('All');

  const metrics = useMemo(() => computeDashboardMetrics(recentScans), [recentScans]);
  const trendPoints = useMemo(
    () => buildTrendPoints(recentScans, trendWindow),
    [recentScans, trendWindow],
  );
  const visibleScans = useMemo(
    () => filterDashboardScans(recentScans, searchQuery, tableVerdictFilter),
    [recentScans, searchQuery, tableVerdictFilter],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!inputText.trim()) {
      setErrorMsg('Please paste a suspicious SMS, WhatsApp message, job offer, or link first.');
      return;
    }

    setIsAnalyzing(true);
    try {
      const report = await onAnalyzeMessage(inputText, 'general');
      setLatestReport(report);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to complete AI analysis. Please try again.',
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Compute SVG polyline coordinates for Threat Trend chart
  const svgW = 560;
  const svgH = 210;
  const padX = 28;
  const padY = 24;
  const chartCoords = useMemo(() => {
    if (trendPoints.length === 0) return [];
    const usableW = svgW - padX * 2;
    const usableH = svgH - padY * 2;
    return trendPoints.map((pt, idx) => {
      const x =
        trendPoints.length === 1
          ? svgW / 2
          : padX + (idx / (trendPoints.length - 1)) * usableW;
      const y = padY + ((100 - pt.score) / 100) * usableH;
      return { ...pt, x, y };
    });
  }, [trendPoints]);

  const polylineStr = chartCoords.map((c) => `${c.x},${c.y}`).join(' ');
  const areaPathStr =
    chartCoords.length > 0
      ? `M ${chartCoords[0].x},${svgH - padY} ` +
        chartCoords.map((c) => `L ${c.x},${c.y}`).join(' ') +
        ` L ${chartCoords[chartCoords.length - 1].x},${svgH - padY} Z`
      : '';

  return (
    <div className="space-y-6">
      {/* Row 1: 4-Column KPI Strip */}
      <section
        aria-label="Scan summary metrics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <button
          type="button"
          onClick={() => setTableVerdictFilter('All')}
          className={`cyber-card flex flex-col items-center justify-between rounded-2xl p-5 text-center transition-colors hover:border-[#2DD4BF]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
            tableVerdictFilter === 'All' ? 'ring-1 ring-[#2DD4BF]/30' : ''
          }`}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#1E4441] bg-[#0B2322] text-slate-300">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="mt-3 text-sm font-medium text-slate-300">Total Scans</div>
          <div className="mt-1 font-mono text-3xl font-bold text-white tabular-nums">
            {metrics.total}
          </div>
          <div className="mt-3 text-xs text-slate-400">
            Average score{' '}
            <span className="font-mono font-semibold text-slate-200 tabular-nums">
              {metrics.averageScore}/100
            </span>
          </div>
        </button>

        {/* Highlighted Glow Card matching reference screenshot */}
        <button
          type="button"
          onClick={() => setTableVerdictFilter('High Risk')}
          className={`cyber-card-glow flex flex-col items-center justify-between rounded-2xl p-5 text-center transition-colors hover:border-[#2DD4BF]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
            tableVerdictFilter === 'High Risk' ? 'ring-1 ring-[#2DD4BF]' : ''
          }`}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2DD4BF]/45 bg-[#0F3130] text-[#2DD4BF]">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="mt-3 text-sm font-medium text-slate-200">
            High Risk Threats
          </div>
          <div className="mt-1 font-mono text-3xl font-bold text-white tabular-nums">
            {metrics.highRisk}
          </div>
          <div className="mt-3 text-xs text-slate-300">
            <span className="font-mono font-semibold text-red-300 tabular-nums">
              {metrics.highPct}%
            </span>{' '}
            of recorded scans
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTableVerdictFilter('Suspicious')}
          className={`cyber-card flex flex-col items-center justify-between rounded-2xl p-5 text-center transition-colors hover:border-[#2DD4BF]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
            tableVerdictFilter === 'Suspicious' ? 'ring-1 ring-[#2DD4BF]/50' : ''
          }`}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#1E4441] bg-[#0B2322] text-amber-300">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="mt-3 text-sm font-medium text-slate-300">
            Suspicious Alerts
          </div>
          <div className="mt-1 font-mono text-3xl font-bold text-white tabular-nums">
            {metrics.suspicious}
          </div>
          <div className="mt-3 text-xs text-slate-400">
            <span className="font-mono font-semibold text-amber-300 tabular-nums">
              {metrics.suspiciousPct}%
            </span>{' '}
            need verification
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTableVerdictFilter('Safe')}
          className={`cyber-card flex flex-col items-center justify-between rounded-2xl p-5 text-center transition-colors hover:border-[#2DD4BF]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
            tableVerdictFilter === 'Safe' ? 'ring-1 ring-[#2DD4BF]/50' : ''
          }`}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#1E4441] bg-[#0B2322] text-[#2DD4BF]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="mt-3 text-sm font-medium text-slate-300">
            Safe Verified
          </div>
          <div className="mt-1 font-mono text-3xl font-bold text-white tabular-nums">
            {metrics.safe}
          </div>
          <div className="mt-3 text-xs text-slate-400">
            <span className="font-mono font-semibold text-[#2DD4BF] tabular-nums">
              {metrics.safePct}%
            </span>{' '}
            no threat detected
          </div>
        </button>
      </section>

      {/* Row 2: Threat Trend Chart + Severity Distribution */}
      <section className="grid gap-5 lg:grid-cols-12">
        {/* Left: Threat Trend by Severity */}
        <div className="cyber-card flex flex-col justify-between rounded-2xl p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-white">
              Threat Trend by Severity
            </h2>
            <div
              role="group"
              aria-label="Trend window"
              className="inline-flex rounded-lg border border-[#173533] bg-[#061515] p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => setTrendWindow(7)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                  trendWindow === 7
                    ? 'bg-[#123331] text-[#2DD4BF]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Last 7 Scans
              </button>
              <button
                type="button"
                onClick={() => setTrendWindow(14)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                  trendWindow === 14
                    ? 'bg-[#123331] text-[#2DD4BF]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Last 14 Scans
              </button>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-xl border border-[#122D2B] bg-[#041010] p-3">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="h-52 w-full"
              role="img"
              aria-label="Chronological risk score trend chart"
            >
              <defs>
                <linearGradient id="cyberAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.02" />
                </linearGradient>
                <pattern
                  id="cyberDots"
                  width="24"
                  height="24"
                  patternUnits="userSpaceOnUse"
                >
                  <circle cx="2" cy="2" r="1" fill="#133835" />
                </pattern>
              </defs>

              {/* Dotted Cyber Grid */}
              <rect width={svgW} height={svgH} fill="url(#cyberDots)" />

              {/* Horizontal threshold lines */}
              {[25, 50, 75].map((pct) => {
                const y = padY + ((100 - pct) / 100) * (svgH - padY * 2);
                return (
                  <g key={pct}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={svgW - padX}
                      y2={y}
                      stroke="#12312F"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={6}
                      y={y + 4}
                      fill="#5A7A78"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {pct}
                    </text>
                  </g>
                );
              })}

              {chartCoords.length > 0 ? (
                <>
                  <path d={areaPathStr} fill="url(#cyberAreaGrad)" />
                  <polyline
                    fill="none"
                    stroke="#2DD4BF"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polylineStr}
                  />
                  {chartCoords.map((pt) => (
                    <g key={pt.id}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="5"
                        fill="#041010"
                        stroke="#2DD4BF"
                        strokeWidth="2.5"
                      />
                      <text
                        x={pt.x}
                        y={pt.y - 10}
                        textAnchor="middle"
                        fill="#E2E8F0"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {pt.score}
                      </text>
                    </g>
                  ))}
                </>
              ) : (
                <text
                  x={svgW / 2}
                  y={svgH / 2}
                  textAnchor="middle"
                  fill="#6E8E8C"
                  fontSize="13"
                >
                  Run your first scan below to plot real-time risk scores
                </text>
              )}
            </svg>
          </div>
        </div>

        {/* Right: Severity Distribution */}
        <div className="cyber-card flex flex-col justify-between rounded-2xl p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-white">
              Severity Distribution
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-semibold text-[#2DD4BF] hover:underline whitespace-nowrap"
            >
              View All
            </button>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-[#122D2B] bg-[#041010] px-4 py-5">
            {/* Geometric 3-Vertex Cyber Loop visual matching screenshot */}
            <div className="relative flex w-full max-w-[260px] flex-col items-center">
              <svg
                viewBox="0 0 260 190"
                className="h-40 w-full"
                role="img"
                aria-label={`Severity distribution: High Risk ${metrics.highPct}%, Suspicious ${metrics.suspiciousPct}%, Safe ${metrics.safePct}%`}
              >
                <defs>
                  <linearGradient id="triTeal" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#2DD4BF" />
                    <stop offset="100%" stopColor="#0D4F4A" />
                  </linearGradient>
                  <linearGradient id="triAmber" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#34D399" />
                    <stop offset="100%" stopColor="#0F766E" />
                  </linearGradient>
                  <linearGradient id="triDark" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#14B8A6" />
                    <stop offset="100%" stopColor="#082423" />
                  </linearGradient>
                </defs>

                {/* Triangular interlocking ribbons */}
                <path
                  d="M115 26 C123 12, 137 12, 145 26 L195 118 C203 132, 196 148, 180 148 L142 148 C132 148, 126 140, 131 130 L152 92 L115 26 Z"
                  fill="url(#triDark)"
                  opacity="0.92"
                />
                <path
                  d="M115 26 C123 12, 137 12, 145 26 L160 54 L106 148 L80 148 C64 148, 57 132, 65 118 L115 26 Z"
                  fill="url(#triTeal)"
                  opacity="0.9"
                />
                <path
                  d="M65 118 C57 132, 64 148, 80 148 L180 148 C196 148, 203 132, 195 118 L180 108 L80 108 L65 118 Z"
                  fill="url(#triAmber)"
                  opacity="0.95"
                />

                {/* Top Node Label: High Risk */}
                <text
                  x="130"
                  y="43"
                  textAnchor="middle"
                  fill="#041111"
                  fontSize="11"
                  fontWeight="700"
                >
                  High {metrics.highPct}%
                </text>

                {/* Bottom Left Node: Suspicious */}
                <text
                  x="96"
                  y="133"
                  textAnchor="middle"
                  fill="#041111"
                  fontSize="11"
                  fontWeight="700"
                >
                  Warn {metrics.suspiciousPct}%
                </text>

                {/* Bottom Right Node: Safe */}
                <text
                  x="170"
                  y="133"
                  textAnchor="middle"
                  fill="#ECFDF5"
                  fontSize="11"
                  fontWeight="700"
                >
                  Safe {metrics.safePct}%
                </text>
              </svg>

              <p className="mt-1 text-center text-xs text-slate-400">
                {recentScans.length === 0
                  ? 'No scans recorded yet'
                  : 'Current scans by risk verdict'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Row 3: Real-Time AI Scam Analyzer */}
      <section className="cyber-card rounded-2xl p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="quick-analyzer-input"
              className="font-display text-lg font-bold text-white"
            >
              AI Scam Analyzer
            </label>
            {inputText && (
              <button
                type="button"
                onClick={() => {
                  setInputText('');
                  setErrorMsg(null);
                }}
                className="text-xs font-medium text-slate-400 hover:text-white"
              >
                Clear text
              </button>
            )}
          </div>

          <textarea
            id="quick-analyzer-input"
            rows={3}
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              setErrorMsg(null);
            }}
            placeholder="Paste any suspicious SMS, WhatsApp forward, job offer, or link here for instant AI analysis..."
            className="w-full rounded-xl border border-[#173533] bg-[#041111] p-4 text-sm leading-relaxed text-white placeholder:text-slate-500 focus:border-[#14B8A6] focus:outline-none sm:text-base"
          />

          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm text-red-200"
            >
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isAnalyzing}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#14B8A6] px-5 py-2.5 text-sm font-bold text-[#041111] transition-colors hover:bg-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Analyzing with AI...</span>
              </>
            ) : (
              <>
                <span>Analyze Now</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      </section>

      {/* Dedicated Scanners: Spacious Cards with Descriptions */}
      <section aria-labelledby="dedicated-scanners-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2
            id="dedicated-scanners-heading"
            className="font-display text-lg font-semibold text-white"
          >
            Dedicated Scanners
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onNavigate('scanner')}
            className="cyber-card group flex items-start gap-4 rounded-2xl p-5 text-left transition-colors hover:border-[#2DD4BF]/60 hover:bg-[#0B2221] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#14B8A6]/40 bg-[#0D2B2A] text-[#2DD4BF]">
              <MessageSquareWarning className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-base font-bold text-white group-hover:text-[#2DD4BF]">
                  Message Scanner
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#2DD4BF]"
                  aria-hidden="true"
                />
              </div>
              <p className="text-sm leading-relaxed text-slate-300">
                Inspect suspicious SMS, WhatsApp forwards, bank KYC alerts, and fake job offers for urgency traps and fraud cues.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('link-checker')}
            className="cyber-card group flex items-start gap-4 rounded-2xl p-5 text-left transition-colors hover:border-[#2DD4BF]/60 hover:bg-[#0B2221] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#14B8A6]/40 bg-[#0D2B2A] text-[#2DD4BF]">
              <Link2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-base font-bold text-white group-hover:text-[#2DD4BF]">
                  Link Checker
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#2DD4BF]"
                  aria-hidden="true"
                />
              </div>
              <p className="text-sm leading-relaxed text-slate-300">
                Check unknown website URLs for lookalike domains, missing HTTPS encryption, and phishing redirects before clicking.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('pdf-scanner')}
            className="cyber-card group flex items-start gap-4 rounded-2xl p-5 text-left transition-colors hover:border-[#2DD4BF]/60 hover:bg-[#0B2221] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#14B8A6]/40 bg-[#0D2B2A] text-[#2DD4BF]">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-base font-bold text-white group-hover:text-[#2DD4BF]">
                  PDF Scanner
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#2DD4BF]"
                  aria-hidden="true"
                />
              </div>
              <p className="text-sm leading-relaxed text-slate-300">
                Upload job offer letters, police or court notices, invoices, and KYC forms to detect hidden scam demands.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('image-scanner')}
            className="cyber-card group flex items-start gap-4 rounded-2xl p-5 text-left transition-colors hover:border-[#2DD4BF]/60 hover:bg-[#0B2221] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#14B8A6]/40 bg-[#0D2B2A] text-[#2DD4BF]">
              <ImageIcon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-base font-bold text-white group-hover:text-[#2DD4BF]">
                  Image Scanner
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#2DD4BF]"
                  aria-hidden="true"
                />
              </div>
              <p className="text-sm leading-relaxed text-slate-300">
                Scan WhatsApp screenshots, payment receipts, and UPI QR codes to spot fake payment traps and edited proofs.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Inline AI Scan Report Result */}
      {isAnalyzing && (
        <div
          aria-live="polite"
          className="cyber-card rounded-2xl p-6"
        >
          <div className="flex items-center gap-3 text-sm font-medium text-slate-200 sm:text-base">
            <Loader2 className="h-5 w-5 animate-spin text-[#2DD4BF]" aria-hidden="true" />
            <span>Checking urgency language, links, and known scam indicators...</span>
          </div>
        </div>
      )}

      {!isAnalyzing && latestReport && (
        <RiskReportCard
          report={latestReport}
          onOpenEmergency={() => onNavigate('emergency')}
        />
      )}

      {/* Row 4: Recent Threats / Scan Log Table matching reference bottom table */}
      <section aria-labelledby="recent-table-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="recent-table-heading" className="font-display text-lg font-semibold text-white">
            Recent Scan Activity
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', 'High Risk', 'Suspicious', 'Safe'] as const).map((status) => {
              const active = tableVerdictFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setTableVerdictFilter(status)}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#123331] text-[#2DD4BF]'
                      : 'text-slate-400 hover:bg-[#091C1C] hover:text-white'
                  }`}
                >
                  {status}
                </button>
              );
            })}
          </div>
        </div>

        {visibleScans.length === 0 ? (
          <div className="cyber-card rounded-2xl px-6 py-10 text-center">
            <p className="text-base font-semibold text-white">
              {recentScans.length === 0
                ? 'Your scan log is fresh and empty'
                : 'No scans match your current filter'}
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-400">
              {recentScans.length === 0
                ? 'Run a message, URL, PDF, or screenshot check above to save private scan reports to your account.'
                : 'Try clearing the search bar or switching the severity filter to All.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-[720px] space-y-2">
              {/* Header row */}
              <div className="grid grid-cols-12 items-center gap-3 px-5 py-2 text-xs font-medium text-slate-400">
                <div className="col-span-2">Severity</div>
                <div className="col-span-4">Scanned Item</div>
                <div className="col-span-1">Type</div>
                <div className="col-span-2">Date</div>
                <div className="col-span-1 text-right">Score</div>
                <div className="col-span-2 text-right">Action</div>
              </div>

              {/* Clean floating dark row cards matching reference */}
              {visibleScans.slice(0, 6).map((scan) => {
                const style = getVerdictStyle(scan.verdict);
                return (
                  <div
                    key={scan.id}
                    className="grid grid-cols-12 items-center gap-3 rounded-xl border border-[#122D2B] bg-[#091A1A] px-5 py-3.5 text-sm transition-colors hover:border-[#1E4B47] hover:bg-[#0D2322]"
                  >
                    <div className={`col-span-2 font-semibold ${style.scoreText}`}>
                      {scan.verdict}
                    </div>
                    <div className="col-span-4 min-w-0">
                      <div className="truncate font-medium text-white">
                        {scan.scamCategory}
                      </div>
                      <div className="truncate text-xs text-slate-400">
                        {scan.input}
                      </div>
                    </div>
                    <div className="col-span-1 text-xs text-slate-300">
                      {SCAN_TYPE_LABELS[scan.type]}
                    </div>
                    <div className="col-span-2 font-mono text-xs text-slate-300 tabular-nums">
                      {formatShortDate(scan.createdAt)}
                    </div>
                    <div className="col-span-1 text-right font-mono text-xs font-bold text-[#2DD4BF] tabular-nums">
                      {scan.riskScore}/100
                    </div>
                    <div className="col-span-2 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectHistoryItem(scan)}
                        className="rounded-lg border border-[#173533] bg-[#061515] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-[#2DD4BF] hover:text-[#2DD4BF]"
                      >
                        View
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

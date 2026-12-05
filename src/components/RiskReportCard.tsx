import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Info,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { RiskVerdict, ScanReport } from '../types/scam';

interface RiskReportCardProps {
  report: ScanReport;
  onOpenEmergency?: () => void;
}

export function getVerdictStyle(verdict: RiskVerdict) {
  switch (verdict) {
    case 'High Risk':
      return {
        badgeBg: 'bg-red-500/15 text-red-300 border-red-400/35',
        barColor: 'bg-red-500',
        scoreText: 'text-red-300',
        Icon: ShieldAlert,
        label: 'HIGH RISK',
      };
    case 'Suspicious':
      return {
        badgeBg: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
        barColor: 'bg-amber-400',
        scoreText: 'text-amber-300',
        Icon: AlertTriangle,
        label: 'SUSPICIOUS',
      };
    case 'Safe':
      return {
        badgeBg: 'bg-[#14B8A6]/15 text-[#2DD4BF] border-[#14B8A6]/40',
        barColor: 'bg-[#2DD4BF]',
        scoreText: 'text-[#2DD4BF]',
        Icon: ShieldCheck,
        label: 'SAFE',
      };
  }
}

function formatScanTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Just now';
  }
}

export function RiskReportCard({ report, onOpenEmergency }: RiskReportCardProps) {
  const style = getVerdictStyle(report.verdict);
  const VerdictIcon = style.Icon;

  return (
    <section
      aria-label="AI Scan Report"
      data-testid="ai-scan-report"
      className="cyber-card rounded-2xl p-6 sm:p-8"
    >
      {/* Header row: Verdict + Numeric Risk Score */}
      <div className="flex flex-col gap-5 border-b border-[#122D2B] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-bold tracking-wide ${style.badgeBg}`}
            >
              <VerdictIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{style.label}</span>
            </span>
            <span className="text-sm text-slate-300">
              {report.scamCategory}
              <span aria-hidden="true" className="mx-2 text-slate-600">
                ·
              </span>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {formatScanTime(report.createdAt)}
              </span>
            </span>
          </div>
          <h3 className="font-display text-xl font-bold text-white sm:text-2xl">
            AI Scan Report
          </h3>
        </div>

        <div className="shrink-0 sm:text-right">
          <div className="text-xs font-medium text-slate-400">Risk Score</div>
          <div
            data-testid="risk-score-value"
            className={`font-mono text-3xl font-bold tabular-nums sm:text-4xl ${style.scoreText}`}
          >
            {report.riskScore}
            <span className="text-lg font-medium text-slate-500">/100</span>
          </div>
        </div>
      </div>

      {/* Risk Progress Bar + Advisory Disclaimer */}
      <div className="space-y-3 border-b border-[#122D2B] py-5">
        <div
          role="progressbar"
          aria-valuenow={report.riskScore}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Risk score ${report.riskScore} out of 100`}
          className="h-2.5 w-full overflow-hidden rounded-full bg-[#041111]"
        >
          <div
            className={`h-full transition-all duration-300 ${style.barColor}`}
            style={{ width: `${Math.max(4, report.riskScore)}%` }}
          />
        </div>
        <p className="text-base leading-relaxed text-slate-100">{report.summary}</p>
        <p className="flex items-start gap-2 text-xs text-slate-400">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span>
            Advisory AI risk score based on content and structure — always confirm independently through official apps or phone numbers.
          </span>
        </p>
      </div>

      {/* Warning Signs & Recommended Actions */}
      <div className="grid gap-8 py-6 md:grid-cols-2">
        <div>
          <h4 className="mb-3 font-display text-base font-semibold text-white">
            {report.verdict === 'Safe' ? 'What we checked' : 'Why is this suspicious?'}
          </h4>
          {report.warningSigns.length > 0 ? (
            <ul className="space-y-2.5">
              {report.warningSigns.map((sign, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-200 sm:text-base"
                >
                  <AlertTriangle
                    className={`mt-1 h-4 w-4 shrink-0 ${
                      report.verdict === 'Safe' ? 'text-slate-400' : 'text-amber-300'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{sign}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-start gap-2.5 text-sm leading-relaxed text-[#2DD4BF] sm:text-base">
              <CheckCircle2 className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>No urgent threats, fake links, or credential requests were detected.</span>
            </p>
          )}
        </div>

        <div>
          <h4 className="mb-3 font-display text-base font-semibold text-white">
            What should you do?
          </h4>
          <ol className="space-y-2.5">
            {report.recommendedActions.map((action, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 text-sm leading-relaxed text-slate-200 sm:text-base"
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#173533] bg-[#061515] font-mono text-xs font-bold text-[#2DD4BF] tabular-nums">
                  {idx + 1}
                </span>
                <span>{action}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* URL Structure Breakdown (if URL inspected) */}
      {report.urlInspection && (
        <div className="border-t border-[#122D2B] py-5">
          <h4 className="mb-3 font-display text-sm font-semibold text-slate-200">
            Link Structure Inspection
          </h4>
          <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-[#122D2B] bg-[#041111] px-3.5 py-2.5">
              <div className="text-xs text-slate-400">Domain Host</div>
              <div className="mt-0.5 truncate font-mono text-xs text-white">
                {report.urlInspection.hostname || 'Invalid host'}
              </div>
            </div>
            <div className="rounded-lg border border-[#122D2B] bg-[#041111] px-3.5 py-2.5">
              <div className="text-xs text-slate-400">Connection</div>
              <div className="mt-0.5 text-xs font-medium text-white">
                {report.urlInspection.usesHttps ? 'HTTPS (Encrypted)' : 'Unencrypted HTTP / Unspecified'}
              </div>
            </div>
            <div className="rounded-lg border border-[#122D2B] bg-[#041111] px-3.5 py-2.5">
              <div className="text-xs text-slate-400">Domain Ending</div>
              <div className="mt-0.5 font-mono text-xs text-white">
                {report.urlInspection.tld ? `.${report.urlInspection.tld}` : 'N/A'}
                {report.urlInspection.hasSuspiciousTld ? ' (High-risk TLD)' : ''}
              </div>
            </div>
            <div className="rounded-lg border border-[#122D2B] bg-[#041111] px-3.5 py-2.5">
              <div className="text-xs text-slate-400">Link Shortener / IP</div>
              <div className="mt-0.5 text-xs font-medium text-white">
                {report.urlInspection.isIpAddress
                  ? 'Raw IP Address'
                  : report.urlInspection.isShortener
                    ? 'Shortened Link'
                    : 'Standard Web Address'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Recommendation Bar */}
      <div className="flex flex-col gap-4 border-t border-[#122D2B] pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-xs font-semibold text-[#2DD4BF]">
            ScamShield Recommendation
          </div>
          <p className="mt-1 text-sm font-medium text-white sm:text-base">
            {report.scamShieldAdvice}
          </p>
        </div>

        {report.verdict !== 'Safe' && onOpenEmergency && (
          <button
            type="button"
            onClick={onOpenEmergency}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-[#173533] bg-[#061515] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:border-[#2DD4BF] hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <span>Already Clicked or Paid?</span>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}

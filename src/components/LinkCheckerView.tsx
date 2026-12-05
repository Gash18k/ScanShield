import { useMemo, useState } from 'react';
import { ArrowRight, Globe, Loader2, ShieldCheck, ShieldAlert } from 'lucide-react';
import { URL_PRESETS } from '../data/scamExamples';
import type { NavSection, ScanReport } from '../types/scam';
import { inspectUrlStructure } from '../utils/scamHeuristics';
import { RiskReportCard } from './RiskReportCard';

interface LinkCheckerViewProps {
  onAnalyzeUrl: (url: string) => Promise<ScanReport>;
  onNavigate: (section: NavSection) => void;
}

export function LinkCheckerView({
  onAnalyzeUrl,
  onNavigate,
}: LinkCheckerViewProps) {
  const [urlInput, setUrlInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ScanReport | null>(null);

  const liveStructurePreview = useMemo(() => {
    if (!urlInput.trim()) return null;
    return inspectUrlStructure(urlInput);
  }, [urlInput]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!urlInput.trim()) {
      setError('Please enter a website link (URL) to inspect.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await onAnalyzeUrl(urlInput);
      setReport(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to check this URL right now.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
          Suspicious Link Checker
        </h1>
        <p className="max-w-2xl text-base text-slate-300">
          Paste any unknown link before clicking. ScamShield AI inspects the domain name, extension, encryption, and lookalike indicators without visiting the webpage.
        </p>
      </div>

      <section className="cyber-card section-pop rounded-2xl p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label
              htmlFor="link-checker-input"
              className="block text-sm font-semibold text-slate-200"
            >
              Website Link (URL)
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Globe
                  className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="link-checker-input"
                  type="text"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    setError(null);
                  }}
                  placeholder="https://example.com or http://hdfc-kyc-verify-now.xyz/login"
                  className="min-h-[48px] w-full rounded-xl border border-[#173533] bg-[#041111] pl-11 pr-4 font-mono text-sm text-white placeholder:font-sans placeholder:text-slate-500 focus:border-[#14B8A6] focus:outline-none sm:text-base"
                />
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#14B8A6] px-6 py-3 text-base font-bold text-[#041111] transition-colors hover:bg-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    <span>Checking Link...</span>
                  </>
                ) : (
                  <>
                    <span>Check Link</span>
                    <ArrowRight className="h-5 w-5" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Instant local domain preview */}
          {liveStructurePreview && liveStructurePreview.validSyntax && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-[#122D2B] bg-[#041111] px-4 py-3 text-xs text-slate-300">
              <span>
                Host:{' '}
                <strong className="font-mono text-white">
                  {liveStructurePreview.hostname}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1">
                {liveStructurePreview.usesHttps ? (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                    <span className="text-[#2DD4BF]">HTTPS</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                    <span className="text-amber-300">Not HTTPS</span>
                  </>
                )}
              </span>
              {liveStructurePreview.tld && (
                <span>
                  Ending:{' '}
                  <strong className="font-mono text-white">
                    .{liveStructurePreview.tld}
                  </strong>
                </span>
              )}
            </div>
          )}

          {/* URL Presets */}
          <div className="space-y-2 border-t border-[#122D2B] pt-4">
            <div className="text-xs font-medium text-slate-400">
              Test with example links:
            </div>
            <div className="flex flex-wrap gap-2">
              {URL_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setUrlInput(preset.url);
                    setError(null);
                  }}
                  className="rounded-lg border border-[#173533] bg-[#041111] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-[#2DD4BF] hover:text-[#2DD4BF] whitespace-nowrap shrink-0"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm text-red-200"
            >
              {error}
            </div>
          )}
        </form>
      </section>

      {isLoading && (
        <div
          aria-live="polite"
          className="cyber-card rounded-2xl p-6 sm:p-8"
        >
          <div className="flex items-center gap-3 text-base font-medium text-slate-200">
            <Loader2 className="h-5 w-5 animate-spin text-[#2DD4BF]" aria-hidden="true" />
            <span>Inspecting domain pattern, extension, and phishing cues...</span>
          </div>
        </div>
      )}

      {!isLoading && report && (
        <RiskReportCard
          report={report}
          onOpenEmergency={() => onNavigate('emergency')}
        />
      )}
    </div>
  );
}

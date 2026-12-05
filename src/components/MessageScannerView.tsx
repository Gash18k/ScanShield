import { useState } from 'react';
import { ArrowRight, ClipboardPaste, Loader2, Trash2 } from 'lucide-react';
import { SCAM_MESSAGE_PRESETS } from '../data/scamExamples';
import type { MessageContext, NavSection, ScanReport } from '../types/scam';
import { RiskReportCard } from './RiskReportCard';

interface MessageScannerViewProps {
  onAnalyzeMessage: (message: string, context: MessageContext) => Promise<ScanReport>;
  onNavigate: (section: NavSection) => void;
}

const CONTEXT_OPTIONS: Array<{ id: MessageContext; label: string }> = [
  { id: 'general', label: 'General SMS / WhatsApp' },
  { id: 'bank', label: 'Bank / KYC / UPI' },
  { id: 'courier', label: 'Courier / Customs' },
  { id: 'job', label: 'Job / Part-Time Offer' },
  { id: 'digital_arrest', label: 'Police / Govt Threat' },
];

export function MessageScannerView({
  onAnalyzeMessage,
  onNavigate,
}: MessageScannerViewProps) {
  const [message, setMessage] = useState('');
  const [context, setContext] = useState<MessageContext>('general');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ScanReport | null>(null);

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        setMessage(clip);
        setError(null);
      }
    } catch {
      setError('Clipboard access was blocked by the browser. Please paste directly into the box.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!message.trim()) {
      setError('Please paste or type a message to scan.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await onAnalyzeMessage(message, context);
      setReport(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to analyze this message right now.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
          AI Message Scanner
        </h1>
        <p className="max-w-2xl text-base text-slate-300">
          Paste any suspicious SMS, WhatsApp forward, email, or job offer. ScamShield AI checks for urgency traps, impersonation, fake links, and financial red flags.
        </p>
      </div>

      <section className="cyber-card section-pop rounded-2xl p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Context Selector */}
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-slate-200">
              What kind of message is this?
            </span>
            <div className="flex flex-wrap gap-2">
              {CONTEXT_OPTIONS.map((opt) => {
                const active = context === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setContext(opt.id)}
                    className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
                      active
                        ? 'border-[#14B8A6] bg-[#14B8A6] text-[#041111] font-semibold'
                        : 'border-[#173533] bg-[#041111] text-slate-300 hover:border-[#2DD4BF]/50 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Message Input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-4">
              <label
                htmlFor="message-scanner-textarea"
                className="text-sm font-semibold text-slate-200"
              >
                Suspicious Message Text
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handlePaste}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2DD4BF] hover:underline"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Paste</span>
                </button>
                {message && (
                  <button
                    type="button"
                    onClick={() => {
                      setMessage('');
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>

            <textarea
              id="message-scanner-textarea"
              rows={5}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setError(null);
              }}
              placeholder="Example: Your bank account will be blocked today. Complete your KYC immediately using this link..."
              className="w-full rounded-xl border border-[#173533] bg-[#041111] p-4 text-base leading-relaxed text-white placeholder:text-slate-500 focus:border-[#14B8A6] focus:outline-none"
            />
            <div className="flex justify-between text-xs text-slate-400">
              <span>We do not click links inside the message.</span>
              <span className="font-mono tabular-nums">{message.length} characters</span>
            </div>
          </div>

          {/* Demo Message Presets */}
          <div className="space-y-2 border-t border-[#122D2B] pt-4">
            <div className="text-xs font-medium text-slate-400">
              Or load a realistic example to test:
            </div>
            <div className="flex flex-wrap gap-2">
              {SCAM_MESSAGE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setMessage(preset.content);
                    setContext(preset.context);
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

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#14B8A6] px-6 py-3 text-base font-bold text-[#041111] transition-colors hover:bg-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>Scanning Message...</span>
              </>
            ) : (
              <>
                <span>Scan Message</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      </section>

      {isLoading && (
        <div
          aria-live="polite"
          className="cyber-card rounded-2xl p-6 sm:p-8"
        >
          <div className="flex items-center gap-3 text-base font-medium text-slate-200">
            <Loader2 className="h-5 w-5 animate-spin text-[#2DD4BF]" aria-hidden="true" />
            <span>Analyzing message patterns and preparing your risk report...</span>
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

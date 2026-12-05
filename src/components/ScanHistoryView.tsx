import { useMemo, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import type { NavSection, RiskVerdict, ScanReport, ScanType } from '../types/scam';
import { filterScanHistory } from '../utils/scamHeuristics';
import { RiskReportCard, getVerdictStyle } from './RiskReportCard';

const SCAN_TYPE_LABELS: Record<ScanType, string> = {
  message: 'Message Scan',
  url: 'Link Check',
  pdf: 'PDF Scan',
  image: 'Image Scan',
};

interface ScanHistoryViewProps {
  history: ScanReport[];
  selectedReport: ScanReport | null;
  searchQuery?: string;
  onSelectReport: (report: ScanReport | null) => void;
  onDeleteReport: (id: string) => void;
  onClearHistory: () => void;
  onNavigate: (section: NavSection) => void;
}

const FILTERS: Array<'All' | RiskVerdict> = ['All', 'High Risk', 'Suspicious', 'Safe'];

export function ScanHistoryView({
  history,
  selectedReport,
  searchQuery = '',
  onSelectReport,
  onDeleteReport,
  onClearHistory,
  onNavigate,
}: ScanHistoryViewProps) {
  const [localQuery, setLocalQuery] = useState('');
  const [filter, setFilter] = useState<'All' | RiskVerdict>('All');

  const effectiveQuery = localQuery || searchQuery;

  const filtered = useMemo(
    () => filterScanHistory(history, effectiveQuery, filter),
    [history, effectiveQuery, filter],
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Scan History
          </h1>
          <p className="text-base text-slate-300">
            Review past message, link, PDF, and image scans saved privately to your account.
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg border border-[#173533] bg-[#081919] px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-red-400/50 hover:text-red-300"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Clear All History</span>
          </button>
        )}
      </div>

      {/* Filter & Search Bar */}
      <section className="cyber-card section-pop flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by risk verdict">
          {FILTERS.map((item) => {
            const active = filter === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#14B8A6] text-[#041111] font-semibold'
                    : 'bg-[#041111] text-slate-300 hover:text-white'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Filter scan history"
            value={localQuery}
            onChange={(e) => setLocalQuery(e.target.value)}
            placeholder="Filter saved scans..."
            className="min-h-[42px] w-full rounded-lg border border-[#173533] bg-[#041111] pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-[#14B8A6] focus:outline-none"
          />
        </div>
      </section>

      {/* Selected Report Inspection */}
      {selectedReport && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#2DD4BF]">
              Selected Scan Report
            </h2>
            <button
              type="button"
              onClick={() => onSelectReport(null)}
              className="text-sm font-medium text-slate-300 hover:text-white"
            >
              Close Report
            </button>
          </div>
          <RiskReportCard
            report={selectedReport}
            onOpenEmergency={() => onNavigate('emergency')}
          />
        </div>
      )}

      {/* History List or Empty State */}
      {filtered.length === 0 ? (
        <section className="cyber-card section-pop rounded-2xl p-10 text-center">
          <h2 className="font-display text-xl font-bold text-white">
            {history.length === 0 ? 'No saved scans yet' : 'No matching scans found'}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-300">
            {history.length === 0
              ? 'Analyze any suspicious message, link, PDF notice, or screenshot to store its AI risk report here.'
              : 'Try clearing your search text or selecting "All" verdicts.'}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('scanner')}
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-[#14B8A6] px-5 py-2.5 text-sm font-bold text-[#041111] hover:bg-[#2DD4BF]"
          >
            Scan a Message
          </button>
        </section>
      ) : (
        <section
          aria-label="Saved scans list"
          className="cyber-card section-pop divide-y divide-[#122D2B] rounded-2xl overflow-hidden"
        >
          {filtered.map((item) => {
            const style = getVerdictStyle(item.verdict);
            const Icon = style.Icon;
            const isSelected = selectedReport?.id === item.id;
            return (
              <div
                key={item.id}
                className={`flex flex-col gap-4 p-5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                  isSelected ? 'bg-[#0E2928]' : 'hover:bg-[#091D1D]'
                }`}
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-400">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-semibold ${style.badgeBg}`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{item.verdict}</span>
                    </span>
                    <span className="font-mono font-bold text-slate-100 tabular-nums">
                      {item.riskScore}/100
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{SCAN_TYPE_LABELS[item.type]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.scamCategory}</span>
                  </div>
                  <p className="line-clamp-2 text-sm font-medium text-white sm:text-base">
                    {item.input}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectReport(item)}
                    className="rounded-lg border border-[#173533] bg-[#041111] px-3.5 py-2 text-xs font-semibold text-white hover:border-[#2DD4BF] hover:text-[#2DD4BF]"
                  >
                    {isSelected ? 'Viewing' : 'View Report'}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete scan ${item.scamCategory}`}
                    onClick={() => onDeleteReport(item.id)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#173533] bg-[#041111] text-slate-400 hover:border-red-400/50 hover:text-red-300"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}

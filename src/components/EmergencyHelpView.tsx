import { useState } from 'react';
import { CheckSquare, PhoneCall, ShieldAlert, Square } from 'lucide-react';
import { EMERGENCY_TRIAGE_OPTIONS } from '../data/scamExamples';

export function EmergencyHelpView() {
  const [selectedIds, setSelectedIds] = useState<string[]>(['sent-money']);

  const toggleOption = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const activeOptions = EMERGENCY_TRIAGE_OPTIONS.filter((opt) =>
    selectedIds.includes(opt.id),
  );

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
          Emergency Help
        </h1>
        <p className="max-w-2xl text-base text-slate-300">
          Stay calm and act quickly. Select what happened below to see the most important steps to protect your bank account and report the fraud.
        </p>
      </div>

      {/* Urgent Helpline Banner */}
      <section className="cyber-card-glow section-pop rounded-2xl p-6 sm:p-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#2DD4BF]">
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              <span>Cyber Crime Helpline (India)</span>
            </div>
            <div className="font-mono text-2xl font-bold text-white tabular-nums">
              Dial 1930
            </div>
            <p className="text-sm text-slate-300">
              Report financial fraud immediately at <strong className="text-white">cybercrime.gov.in</strong> (or your local national cyber helpline).
            </p>
          </div>

          <div className="space-y-1.5 border-t border-[#122D2B] pt-4 md:border-t-0 md:pt-0">
            <div className="text-sm font-semibold text-[#2DD4BF]">
              Call Your Bank Immediately
            </div>
            <div className="text-lg font-bold text-white">
              Freeze Cards &amp; UPI
            </div>
            <p className="text-sm text-slate-300">
              Use only the phone number printed on the back of your bank card or inside your official banking app.
            </p>
          </div>

          <div className="space-y-1.5 border-t border-[#122D2B] pt-4 md:border-t-0 md:pt-0">
            <div className="text-sm font-semibold text-[#2DD4BF]">
              Preserve Evidence
            </div>
            <div className="text-lg font-bold text-white">
              Save Screenshots &amp; IDs
            </div>
            <p className="text-sm text-slate-300">
              Keep SMS/WhatsApp messages, scammer phone numbers, URLs, and bank UTR/transaction reference numbers.
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Incident Triage */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="cyber-card section-pop rounded-2xl p-6 lg:col-span-5">
          <h2 className="font-display text-xl font-bold text-white">
            1. Select What Happened
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Choose one or more situations to update your checklist.
          </p>

          <div className="mt-4 space-y-2.5">
            {EMERGENCY_TRIAGE_OPTIONS.map((option) => {
              const checked = selectedIds.includes(option.id);
              return (
                <button
                  key={option.id}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggleOption(option.id)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
                    checked
                      ? 'border-[#14B8A6] bg-[#14B8A6]/10 text-white'
                      : 'border-[#173533] bg-[#041111] text-slate-300 hover:border-[#2DD4BF]/50'
                  }`}
                >
                  {checked ? (
                    <CheckSquare
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#2DD4BF]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Square
                      className="mt-0.5 h-5 w-5 shrink-0 text-slate-500"
                      aria-hidden="true"
                    />
                  )}
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {option.label}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400">
                      {option.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="cyber-card section-pop rounded-2xl p-6 lg:col-span-7">
          <div className="flex items-center gap-2.5 border-b border-[#122D2B] pb-4">
            <ShieldAlert className="h-5 w-5 text-[#2DD4BF]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-white">
              2. Your Immediate Action Plan
            </h2>
          </div>

          {activeOptions.length === 0 ? (
            <p className="py-8 text-sm text-slate-400">
              Select at least one option on the left to view immediate steps.
            </p>
          ) : (
            <div className="divide-y divide-[#122D2B]">
              {activeOptions.map((opt) => (
                <div key={opt.id} className="py-5 first:pt-4 last:pb-1">
                  <h3 className="text-base font-bold text-[#2DD4BF]">
                    {opt.label}
                  </h3>
                  <ol className="mt-3 space-y-2.5">
                    {opt.urgentSteps.map((step, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-3 text-sm leading-relaxed text-slate-100 sm:text-base"
                      >
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[#173533] bg-[#041111] font-mono text-xs font-bold text-[#2DD4BF] tabular-nums">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { SAFETY_GUIDES } from '../data/scamExamples';
import type { NavSection, SafetyGuideItem } from '../types/scam';

interface SafetyGuideViewProps {
  onNavigate: (section: NavSection) => void;
}

type AudienceFilter = 'All' | SafetyGuideItem['audience'];

const AUDIENCES: AudienceFilter[] = [
  'All',
  'Elderly Users',
  'Students & Job Seekers',
  'Banking & UPI',
];

export function SafetyGuideView({ onNavigate }: SafetyGuideViewProps) {
  const [audience, setAudience] = useState<AudienceFilter>('All');
  const [quizChoice, setQuizChoice] = useState<'click' | 'verify' | null>(null);

  const visibleGuides =
    audience === 'All'
      ? SAFETY_GUIDES
      : SAFETY_GUIDES.filter((g) => g.audience === audience);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
          Scam Safety Guide
        </h1>
        <p className="max-w-2xl text-base text-slate-300">
          Plain-language guides to help families, elderly parents, students, and job seekers recognize today’s most common digital scams.
        </p>
      </div>

      {/* Audience Filter Tabs */}
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Filter safety guides by audience"
      >
        {AUDIENCES.map((item) => {
          const active = audience === item;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setAudience(item)}
              className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[#14B8A6] bg-[#14B8A6] text-[#041111] font-semibold'
                  : 'border-[#173533] bg-[#081919] text-slate-200 hover:border-[#2DD4BF]/50'
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>

      {/* Guide Cards */}
      <div className="grid gap-6 md:grid-cols-2">
        {visibleGuides.map((guide) => (
          <article
            key={guide.id}
            className="cyber-card section-pop flex flex-col justify-between rounded-2xl p-6"
          >
            <div className="space-y-4">
              <div className="text-xs font-medium text-[#2DD4BF]">
                {guide.audience}
                <span aria-hidden="true" className="mx-2 text-slate-500">
                  ·
                </span>
                <span className="text-slate-300">{guide.threatType}</span>
              </div>

              <h2 className="font-display text-xl font-bold text-white">
                {guide.title}
              </h2>

              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                {guide.summary}
              </p>

              <div className="rounded-lg border border-[#122D2B] bg-[#041111] p-4 text-sm italic text-amber-200">
                {guide.exampleLine}
              </div>

              <div className="space-y-2 border-t border-[#122D2B] pt-4">
                <h3 className="text-sm font-bold text-white">Warning Signs</h3>
                <ul className="space-y-1.5">
                  {guide.redFlags.map((flag, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
                        aria-hidden="true"
                      />
                      <span>{flag}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2 border-t border-[#122D2B] pt-4">
                <h3 className="text-sm font-bold text-white">How to Stay Safe</h3>
                <ul className="space-y-1.5">
                  {guide.howToStaySafe.map((tip, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-[#A7F3D0]">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]"
                        aria-hidden="true"
                      />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Quick Practice Check */}
      <section className="cyber-card-glow section-pop rounded-2xl p-6 sm:p-8">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="space-y-2 lg:col-span-7">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#2DD4BF]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Quick Safety Check</span>
            </div>
            <h2 className="font-display text-xl font-bold text-white">
              You receive an SMS: &ldquo;Your KYC expires in 2 hours. Tap this link to avoid account freeze.&rdquo; What should you do?
            </h2>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
            <button
              type="button"
              onClick={() => setQuizChoice('click')}
              className={`rounded-lg border px-4 py-3 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                quizChoice === 'click'
                  ? 'border-red-400 bg-red-500/20 text-red-200'
                  : 'border-[#173533] bg-[#041111] text-slate-200 hover:border-white/30'
              }`}
            >
              Tap the link now
            </button>
            <button
              type="button"
              onClick={() => setQuizChoice('verify')}
              className={`rounded-lg border px-4 py-3 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                quizChoice === 'verify'
                  ? 'border-[#2DD4BF] bg-[#14B8A6]/20 text-[#2DD4BF]'
                  : 'border-[#173533] bg-[#041111] text-slate-200 hover:border-[#2DD4BF]/50'
              }`}
            >
              Check official bank app
            </button>
          </div>
        </div>

        {quizChoice === 'click' && (
          <p className="mt-4 rounded-lg border border-red-400/30 bg-red-500/15 p-4 text-sm text-red-200">
            Careful — that urgency deadline (&ldquo;2 hours&rdquo;) is a classic phishing trick. Never tap SMS KYC links; open your bank’s official app directly instead.
          </p>
        )}

        {quizChoice === 'verify' && (
          <div className="mt-4 flex flex-col gap-3 rounded-lg border border-[#14B8A6]/40 bg-[#14B8A6]/15 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[#CCFBF1]">
              Correct! Checking your official bank app directly (or scanning the message first) keeps your money and login safe.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('scanner')}
              className="shrink-0 rounded-lg bg-[#14B8A6] px-4 py-2 text-xs font-bold text-[#041111] hover:bg-[#2DD4BF]"
            >
              Try Message Scanner
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

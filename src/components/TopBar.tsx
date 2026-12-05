import { ChevronRight, Home, Menu, PhoneCall, Search } from 'lucide-react';
import type { NavSection } from '../types/scam';

interface TopBarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  onOpenMobileMenu: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

const SECTION_META: Record<NavSection, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Real-Time Scam Intelligence Overview',
  },
  scanner: {
    title: 'Message Scanner',
    subtitle: 'Analyze SMS, WhatsApp & Email Threats',
  },
  'link-checker': {
    title: 'Link Checker',
    subtitle: 'Inspect Suspicious Domains & URLs',
  },
  'pdf-scanner': {
    title: 'PDF Scanner',
    subtitle: 'Inspect Letters, Invoices & KYC Notices',
  },
  'image-scanner': {
    title: 'Image Scanner',
    subtitle: 'Analyze Chat Screenshots & QR Traps',
  },
  history: {
    title: 'Scan History',
    subtitle: 'Private Saved Risk Reports',
  },
  'safety-guide': {
    title: 'Safety Guide',
    subtitle: 'Plain-English Scam Prevention',
  },
  emergency: {
    title: 'Emergency Help',
    subtitle: 'Immediate Fraud Response & 1930',
  },
};

export function TopBar({
  activeSection,
  onNavigate,
  onOpenMobileMenu,
  searchQuery,
  onSearchChange,
}: TopBarProps) {
  const meta = SECTION_META[activeSection];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeSection !== 'dashboard' && activeSection !== 'history') {
      onNavigate('history');
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#122D2B] bg-[#041111]/95 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Left: Mobile Drawer Toggle + Breadcrumb */}
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#173533] bg-[#081919] text-slate-200 hover:border-[#14B8A6]/50 hover:text-white lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="flex min-w-0 items-center gap-2 text-sm">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              aria-label="Go to Dashboard"
              className="hidden shrink-0 items-center text-slate-400 transition-colors hover:text-[#2DD4BF] sm:inline-flex"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
            </button>
            <ChevronRight
              className="hidden h-3.5 w-3.5 shrink-0 text-slate-600 sm:inline-block"
              aria-hidden="true"
            />
            <span className="shrink-0 font-medium text-slate-300">
              {meta.title}
            </span>
            <span className="hidden truncate font-semibold text-white xl:inline">
              {meta.subtitle}
            </span>
          </div>
        </div>

        {/* Right: Live Search Input + 1 Primary Action */}
        <div className="flex shrink-0 items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="relative hidden sm:block">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search scan history"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search scans..."
              className="min-h-[38px] w-48 rounded-lg border border-[#173533] bg-[#081818] pl-9 pr-3 text-sm text-white placeholder:text-slate-400 focus:border-[#14B8A6] focus:outline-none md:w-64"
            />
          </form>

          <button
            type="button"
            onClick={() => onNavigate('emergency')}
            className={`inline-flex min-h-[38px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
              activeSection === 'emergency'
                ? 'border-[#2DD4BF] bg-[#14B8A6] text-[#041111]'
                : 'border-[#14B8A6]/45 bg-[#0A2322] text-[#2DD4BF] hover:bg-[#14B8A6]/20 hover:text-white'
            }`}
          >
            <PhoneCall className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">1930 Help</span>
            <span className="hidden sm:inline">Emergency 1930</span>
          </button>
        </div>
      </div>
    </header>
  );
}

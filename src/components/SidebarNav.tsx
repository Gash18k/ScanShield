import {
  BookOpen,
  FileText,
  History,
  Image as ImageIcon,
  LayoutDashboard,
  Link2,
  LogOut,
  MessageSquareWarning,
  PhoneCall,
  Shield,
  X,
} from 'lucide-react';
import type { NavSection } from '../types/scam';

interface SidebarNavProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  userName?: string | null;
  userEmail?: string | null;
  isGuest?: boolean;
  onSignOut: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavGroup {
  title: string;
  items: Array<{
    id: NavSection;
    label: string;
    Icon: typeof LayoutDashboard;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
      { id: 'history', label: 'Scan History', Icon: History },
    ],
  },
  {
    title: 'Scanners',
    items: [
      { id: 'scanner', label: 'Message Scanner', Icon: MessageSquareWarning },
      { id: 'link-checker', label: 'Link Checker', Icon: Link2 },
      { id: 'pdf-scanner', label: 'PDF Scanner', Icon: FileText },
      { id: 'image-scanner', label: 'Image Scanner', Icon: ImageIcon },
    ],
  },
  {
    title: 'Protection',
    items: [
      { id: 'safety-guide', label: 'Safety Guide', Icon: BookOpen },
      { id: 'emergency', label: 'Emergency Help', Icon: PhoneCall },
    ],
  },
];

function getInitials(name?: string | null, email?: string | null): string {
  const source = (name || email || 'User').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function SidebarNav({
  activeSection,
  onNavigate,
  userName,
  userEmail,
  isGuest = false,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}: SidebarNavProps) {
  const initials = isGuest ? 'GU' : getInitials(userName, userEmail);
  const displayLabel = isGuest
    ? 'Guest User'
    : userName || userEmail || 'Signed-in User';

  const handleSelect = (section: NavSection) => {
    onNavigate(section);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#061414] px-4 py-5">
      <div className="space-y-6">
        {/* Brand Lockup */}
        <div className="flex items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="flex items-center gap-2.5 whitespace-nowrap rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#14B8A6]/40 bg-[#0D2B2A] text-[#2DD4BF]">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-white">
              ScamShield <span className="font-medium text-[#2DD4BF]">AI</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation sidebar"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#173533] text-slate-300 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav aria-label="Main navigation" className="space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1.5">
              <div className="px-3 text-xs font-medium tracking-wide text-slate-400">
                {group.title}
              </div>
              <div className="space-y-1">
                {group.items.map(({ id, label, Icon }) => {
                  const isActive = activeSection === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleSelect(id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`nav-pop flex min-h-[40px] w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
                        isActive
                          ? 'cyber-nav-active text-white'
                          : 'border border-transparent text-slate-300 hover:border-[#1E4B47] hover:bg-[#0B2020] hover:text-white'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-[#2DD4BF]' : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Account Card matching reference silhouette */}
      <div className="pt-8">
        <div className="relative rounded-xl border border-[#173533] bg-[#0A1A1A] px-4 pb-4 pt-8 text-center">
          <div className="absolute -top-5 left-1/2 flex h-10 w-10 -translate-x-1/2 rotate-45 items-center justify-center rounded-xl border border-[#2DD4BF]/50 bg-[#0F2C2A] shadow-sm">
            <span className="-rotate-45 font-display text-xs font-bold text-[#2DD4BF]">
              {initials}
            </span>
          </div>

          <p className="truncate text-sm font-semibold text-white">
            {displayLabel}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            {isGuest ? 'Temporary guest session' : 'Private safety workspace'}
          </p>

          <button
            type="button"
            onClick={onSignOut}
            className="mt-4 inline-flex min-h-[38px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#14B8A6]/45 bg-[#071616] px-4 py-2 text-xs font-semibold text-[#2DD4BF] transition-colors hover:bg-[#14B8A6]/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{isGuest ? 'Exit Guest Mode' : 'Sign Out'}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0 lg:border-r lg:border-[#122D2B]">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-[#122D2B] bg-[#061414]">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}

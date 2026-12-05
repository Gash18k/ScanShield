import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { SidebarNav } from './components/SidebarNav';
import { TopBar } from './components/TopBar';
import { DashboardView } from './components/DashboardView';
import { MessageScannerView } from './components/MessageScannerView';
import { LinkCheckerView } from './components/LinkCheckerView';
import { PdfScannerView, type PdfScanPayload } from './components/PdfScannerView';
import { ImageScannerView, type ImageScanPayload } from './components/ImageScannerView';
import { ScanHistoryView } from './components/ScanHistoryView';
import { SafetyGuideView } from './components/SafetyGuideView';
import { EmergencyHelpView } from './components/EmergencyHelpView';
import { LoginView } from './components/LoginView';
import { auth, googleProvider } from './lib/firebase';
import {
  clearUserScans,
  deleteUserScan,
  ensureUserProfile,
  saveUserScan,
  subscribeUserScans,
} from './lib/firestoreScans';
import type {
  CustomAuthSession,
  MessageContext,
  NavSection,
  ScanReport,
} from './types/scam';
import {
  clearGuestSession,
  loadGuestScans,
  loadGuestSessionActive,
  prependGuestScan,
  removeGuestScan,
  saveGuestScans,
  saveGuestSessionActive,
} from './utils/guestSession';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [customSession, setCustomSession] = useState<CustomAuthSession | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(() => loadGuestSessionActive());
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [history, setHistory] = useState<ScanReport[]>([]);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [selectedHistoryReport, setSelectedHistoryReport] =
    useState<ScanReport | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const profileSyncRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setHistoryError(null);

      if (nextUser) {
        clearGuestSession();
        setIsGuest(false);
        setCustomSession(null);
        const syncPromise = ensureUserProfile(nextUser).catch((err) => {
          console.error('Failed to sync user profile:', err);
        });
        profileSyncRef.current = syncPromise;
        await syncPromise;
      } else {
        profileSyncRef.current = null;
        if (loadGuestSessionActive()) {
          setIsGuest(true);
          setHistory(loadGuestScans());
        } else {
          setIsGuest(false);
        }
      }
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const uid = user?.uid;
    if (!authReady || !uid) {
      if (!isGuest && !customSession) {
        setHistory([]);
      }
      return;
    }

    const unsubscribe = subscribeUserScans(
      uid,
      (scans) => {
        setHistory(scans);
        setHistoryError(null);
      },
      (err) => {
        setHistoryError(
          err.message.includes('Quota exceeded')
            ? 'Daily database quota reached. Please try again tomorrow.'
            : 'Unable to load your saved scans right now.',
        );
      },
    );

    return unsubscribe;
  }, [authReady, user?.uid, isGuest, customSession]);

  useEffect(() => {
    if (!customSession) return;
    let cancelled = false;

    fetch('/api/user/scans', {
      headers: {
        Authorization: `Bearer ${customSession.token}`,
      },
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'Unable to load saved scans.');
        }
        return Array.isArray(data.scans) ? (data.scans as ScanReport[]) : [];
      })
      .then((scans) => {
        if (!cancelled) {
          setHistory(scans);
          setHistoryError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setHistoryError(
            err instanceof Error ? err.message : 'Unable to load saved scans.',
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [customSession]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup was closed before completing. Click below to try again.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Your browser blocked the sign-in popup. Please allow popups for this site and try again.');
      } else {
        setAuthError(
          err instanceof Error ? err.message : 'Unable to sign in right now. Please try again.',
        );
      }
    }
  };

  const handleCustomAuthSuccess = (session: CustomAuthSession) => {
    setAuthError(null);
    setHistoryError(null);
    clearGuestSession();
    setIsGuest(false);
    setCustomSession(session);
    setHistory([]);
    setSelectedHistoryReport(null);
    setActiveSection('dashboard');
  };

  const handleGuestSignIn = () => {
    setAuthError(null);
    setHistoryError(null);
    setCustomSession(null);
    saveGuestSessionActive(true);
    setIsGuest(true);
    setHistory(loadGuestScans());
    setSelectedHistoryReport(null);
    setActiveSection('dashboard');
  };

  const handleSignOut = async () => {
    if (user) {
      await signOut(auth);
    }
    clearGuestSession();
    setCustomSession(null);
    setIsGuest(false);
    setHistory([]);
    setSelectedHistoryReport(null);
    setActiveSection('dashboard');
  };

  const persistScanReport = async (report: ScanReport) => {
    if (user?.uid) {
      if (profileSyncRef.current) {
        await profileSyncRef.current;
      }
      await saveUserScan(user.uid, report);
      return;
    }

    if (customSession) {
      const res = await fetch('/api/user/scans', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customSession.token}`,
        },
        body: JSON.stringify(report),
      });
      if (res.ok) {
        const data = (await res.json()) as { scan?: ScanReport };
        const saved = data.scan ?? report;
        setHistory((prev) => prependGuestScan(prev, saved));
      }
      return;
    }

    if (isGuest) {
      setHistory((prev) => {
        const next = prependGuestScan(prev, report);
        saveGuestScans(next);
        return next;
      });
    }
  };

  const handleAnalyzeMessage = async (
    message: string,
    context: MessageContext = 'general',
  ): Promise<ScanReport> => {
    const res = await fetch('/api/analyze-message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, context }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Unable to analyze message.');
    }

    const report = data as ScanReport;
    await persistScanReport(report);
    return report;
  };

  const handleAnalyzeUrl = async (url: string): Promise<ScanReport> => {
    const res = await fetch('/api/analyze-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Unable to analyze link.');
    }

    const report = data as ScanReport;
    await persistScanReport(report);
    return report;
  };

  const handleAnalyzePdf = async (
    payload: PdfScanPayload,
  ): Promise<ScanReport> => {
    const res = await fetch('/api/analyze-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Unable to analyze PDF document.');
    }

    const report = data as ScanReport;
    await persistScanReport(report);
    return report;
  };

  const handleAnalyzeImage = async (
    payload: ImageScanPayload,
  ): Promise<ScanReport> => {
    const res = await fetch('/api/analyze-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Unable to analyze image.');
    }

    const report = data as ScanReport;
    await persistScanReport(report);
    return report;
  };

  const handleDeleteReport = async (id: string) => {
    setSelectedHistoryReport((curr) => (curr?.id === id ? null : curr));
    if (user?.uid) {
      await deleteUserScan(user.uid, id);
      return;
    }
    if (customSession) {
      await fetch(`/api/user/scans/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${customSession.token}`,
        },
      });
      setHistory((prev) => removeGuestScan(prev, id));
      return;
    }
    if (isGuest) {
      setHistory((prev) => {
        const next = removeGuestScan(prev, id);
        saveGuestScans(next);
        return next;
      });
    }
  };

  const handleClearHistory = async () => {
    if (history.length === 0) return;
    setSelectedHistoryReport(null);
    if (user?.uid) {
      const ids = history.map((item) => item.id);
      await clearUserScans(user.uid, ids);
      return;
    }
    if (customSession) {
      await fetch('/api/user/scans', {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${customSession.token}`,
        },
      });
      setHistory([]);
      return;
    }
    if (isGuest) {
      setHistory([]);
      saveGuestScans([]);
    }
  };

  const handleSelectHistoryFromDashboard = (report: ScanReport) => {
    setSelectedHistoryReport(report);
    setActiveSection('history');
  };

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#041111] text-slate-200">
        <div className="flex items-center gap-3 text-base font-medium">
          <Loader2 className="h-5 w-5 animate-spin text-[#2DD4BF]" aria-hidden="true" />
          <span>Loading ScamShield AI...</span>
        </div>
      </div>
    );
  }

  if (!user && !customSession && !isGuest) {
    return (
      <LoginView
        onGoogleSignIn={handleGoogleSignIn}
        onCustomAuthSuccess={handleCustomAuthSuccess}
        onGuestSignIn={handleGuestSignIn}
        authError={authError}
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-[#041111] text-slate-100">
      <SidebarNav
        activeSection={activeSection}
        onNavigate={handleNavigate}
        userName={user?.displayName ?? customSession?.user.displayName}
        userEmail={user?.email ?? customSession?.user.identifier}
        isGuest={!user && !customSession && isGuest}
        onSignOut={handleSignOut}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeSection={activeSection}
          onNavigate={handleNavigate}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {historyError && (
            <div
              role="alert"
              className="mb-6 rounded-lg border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm text-red-200"
            >
              {historyError}
            </div>
          )}

          {activeSection === 'dashboard' && (
            <DashboardView
              recentScans={history}
              searchQuery={searchQuery}
              onAnalyzeMessage={handleAnalyzeMessage}
              onNavigate={handleNavigate}
              onSelectHistoryItem={handleSelectHistoryFromDashboard}
            />
          )}

          {activeSection === 'scanner' && (
            <MessageScannerView
              onAnalyzeMessage={handleAnalyzeMessage}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'link-checker' && (
            <LinkCheckerView
              onAnalyzeUrl={handleAnalyzeUrl}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'pdf-scanner' && (
            <PdfScannerView
              onAnalyzePdf={handleAnalyzePdf}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'image-scanner' && (
            <ImageScannerView
              onAnalyzeImage={handleAnalyzeImage}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'history' && (
            <ScanHistoryView
              history={history}
              selectedReport={selectedHistoryReport}
              searchQuery={searchQuery}
              onSelectReport={setSelectedHistoryReport}
              onDeleteReport={handleDeleteReport}
              onClearHistory={handleClearHistory}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'safety-guide' && (
            <SafetyGuideView onNavigate={handleNavigate} />
          )}

          {activeSection === 'emergency' && <EmergencyHelpView />}
        </main>

        <footer className="border-t border-[#122D2B] bg-[#061414] py-5">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div>
              <strong className="text-slate-200">ScamShield AI</strong> · Spot it. Stop it. Before it costs anything.
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => handleNavigate('safety-guide')}
                className="hover:text-[#2DD4BF]"
              >
                Safety Guide
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('emergency')}
                className="hover:text-[#2DD4BF]"
              >
                Emergency Help
              </button>
              <span>Never share your OTP, PIN, or password.</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

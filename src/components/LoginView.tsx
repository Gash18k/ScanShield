import { useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Shield,
} from 'lucide-react';
import type { CustomAuthSession } from '../types/scam';
import {
  parseAuthIdentifier,
  validateDisplayNameInput,
  validatePasswordInput,
} from '../utils/authValidation';

interface LoginViewProps {
  onGoogleSignIn: () => Promise<void>;
  onCustomAuthSuccess: (session: CustomAuthSession) => void;
  onGuestSignIn: () => void;
  authError: string | null;
}

export function LoginView({
  onGoogleSignIn,
  onCustomAuthSuccess,
  onGuestSignIn,
  authError,
}: LoginViewProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [isFormSubmitting, setIsFormSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const isBusy = isFormSubmitting || isGoogleSubmitting;

  const handleToggleMode = (nextMode: 'signin' | 'signup') => {
    setMode(nextMode);
    setFormError(null);
    setPassword('');
    setConfirmPassword('');
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (mode === 'signup') {
      const nameCheck = validateDisplayNameInput(displayName);
      if (!nameCheck.valid) {
        setFormError(nameCheck.error || 'Please enter your full name.');
        return;
      }
    }

    const parsedId = parseAuthIdentifier(identifier);
    if (!parsedId.valid) {
      setFormError(parsedId.error || 'Please enter a valid Gmail address or mobile number.');
      return;
    }

    const pwdCheck = validatePasswordInput(
      password,
      mode === 'signup' ? confirmPassword : undefined,
    );
    if (!pwdCheck.valid) {
      setFormError(pwdCheck.error || 'Please enter a valid password.');
      return;
    }

    setIsFormSubmitting(true);
    try {
      const endpoint = mode === 'signup' ? '/api/auth/register' : '/api/auth/login';
      const bodyPayload =
        mode === 'signup'
          ? { identifier, password, displayName }
          : { identifier, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data?.error || 'Unable to authenticate right now.');
        return;
      }

      onCustomAuthSuccess(data as CustomAuthSession);
    } catch {
      setFormError('Network error while connecting to the authentication server.');
    } finally {
      setIsFormSubmitting(false);
    }
  };

  const handleGoogleClick = async () => {
    setFormError(null);
    setIsGoogleSubmitting(true);
    try {
      await onGoogleSignIn();
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  const combinedError = formError || authError;

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-hidden bg-[#041111] text-slate-100">
      {/* Concept-Relevant Obsidian Shield Architectural Backdrop + Contrast Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_24%_38%,#0D2B2A_0%,#041111_72%)]"
      >
        {!imageFailed && (
          <img
            src="/src/assets/images/login_shield_backdrop_1796458492294.jpg"
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover object-left opacity-80"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#041111]/80 via-[#041111]/60 to-[#041111]/90" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#041111]/70 via-transparent to-[#041111]/85" />
      </div>

      {/* Clean Minimal Brand Header */}
      <header className="border-b border-[#122D2B]/80 bg-[#061414]/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5 whitespace-nowrap">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#14B8A6]/40 bg-[#0D2B2A] text-[#2DD4BF]">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-white">
              ScamShield <span className="font-medium text-[#2DD4BF]">AI</span>
            </span>
          </div>
          <span className="text-xs font-medium text-slate-300 sm:text-sm">
            Real-Time Threat Intelligence
          </span>
        </div>
      </header>

      {/* Main Split Sign-In Experience */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="grid w-full gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
          {/* Left Proposition */}
          <div className="space-y-6 drop-shadow-[0_2px_14px_rgba(4,17,17,0.9)] lg:col-span-6">
            <p className="text-sm font-semibold tracking-wide text-[#2DD4BF]">
              Spot it. Stop it. Before it costs anything.
            </p>
            <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-[44px]">
              Think before you click. Let AI detect the danger.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
              Sign in with your Gmail, mobile number, or Google account—or continue as a guest—to check suspicious SMS messages, WhatsApp forwards, PDF notices, screenshots, and unknown links.
            </p>
          </div>

          {/* Right Sign-In Card */}
          <div className="lg:col-span-6 lg:pl-6">
            <section
              aria-labelledby="login-card-heading"
              className="cyber-card-glow section-pop rounded-2xl p-6 sm:p-8"
            >
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#2DD4BF]">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Workspace Access</span>
                </div>
                <h2
                  id="login-card-heading"
                  className="font-display text-2xl font-bold text-white sm:text-3xl"
                >
                  {mode === 'signin' ? 'Sign in to get started' : 'Create your account'}
                </h2>
                <p className="text-sm leading-relaxed text-slate-300">
                  {mode === 'signin'
                    ? 'Enter your Gmail or mobile number with password.'
                    : 'Register with your Gmail or mobile number to save your scan history.'}
                </p>
              </div>

              {combinedError && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm text-red-200"
                >
                  {combinedError}
                </div>
              )}

              {/* Section 1: Gmail / Mobile No + Password Form */}
              <form onSubmit={handleCustomSubmit} className="mt-5 space-y-3.5">
                {mode === 'signup' && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-display-name"
                      className="block text-xs font-semibold text-slate-200"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-display-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={displayName}
                      onChange={(e) => {
                        setDisplayName(e.target.value);
                        setFormError(null);
                      }}
                      placeholder="Enter your full name"
                      className="min-h-[44px] w-full rounded-xl border border-[#173533] bg-[#041111] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#14B8A6] focus:outline-none"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-identifier"
                    className="block text-xs font-semibold text-slate-200"
                  >
                    Gmail or Mobile Number
                  </label>
                  <input
                    id="auth-identifier"
                    type="text"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="name@gmail.com or 9876543210"
                    className="min-h-[44px] w-full rounded-xl border border-[#173533] bg-[#041111] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#14B8A6] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-semibold text-slate-200"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={
                        mode === 'signin' ? 'current-password' : 'new-password'
                      }
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setFormError(null);
                      }}
                      placeholder={
                        mode === 'signin'
                          ? 'Enter your password'
                          : 'Create password (min 6 characters)'
                      }
                      className="min-h-[44px] w-full rounded-xl border border-[#173533] bg-[#041111] pl-3.5 pr-11 text-sm text-white placeholder:text-slate-500 focus:border-[#14B8A6] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {mode === 'signup' && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-confirm-password"
                      className="block text-xs font-semibold text-slate-200"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="auth-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setFormError(null);
                      }}
                      placeholder="Re-enter password"
                      className="min-h-[44px] w-full rounded-xl border border-[#173533] bg-[#041111] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#14B8A6] focus:outline-none"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isBusy}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#14B8A6] px-6 py-3 text-sm font-bold text-[#041111] transition-colors hover:bg-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {isFormSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>
                        {mode === 'signin' ? 'Signing in...' : 'Creating account...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>
                        {mode === 'signin' ? 'Sign In' : 'Create Account'}
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </>
                  )}
                </button>

                {/* Create Account / Back to Sign In Option */}
                <div className="pt-0.5 text-center text-xs text-slate-300">
                  {mode === 'signin' ? (
                    <>
                      <span>Don’t have an account? </span>
                      <button
                        type="button"
                        onClick={() => handleToggleMode('signup')}
                        className="font-semibold text-[#2DD4BF] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                      >
                        Create account
                      </button>
                    </>
                  ) : (
                    <>
                      <span>Already have an account? </span>
                      <button
                        type="button"
                        onClick={() => handleToggleMode('signin')}
                        className="font-semibold text-[#2DD4BF] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                      >
                        Sign in instead
                      </button>
                    </>
                  )}
                </div>
              </form>

              {/* Divider + Continue with Google + Continue as Guest */}
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-[#173533]" />
                  <span className="text-xs font-medium text-slate-400">or</span>
                  <div className="h-px flex-1 bg-[#173533]" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogleClick}
                  disabled={isBusy}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-3 whitespace-nowrap rounded-xl border border-[#14B8A6]/50 bg-[#0A2524] px-6 py-3 text-sm font-bold text-white transition-colors hover:border-[#2DD4BF] hover:bg-[#0F3230] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                >
                  {isGoogleSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-[#2DD4BF]" aria-hidden="true" />
                      <span>Connecting Google...</span>
                    </>
                  ) : (
                    <>
                      <svg
                        className="h-4 w-4 shrink-0 text-[#2DD4BF]"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          fill="currentColor"
                          d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                        />
                      </svg>
                      <span>Continue with Google</span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                    </>
                  )}
                </button>

                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={onGuestSignIn}
                    disabled={isBusy}
                    className="text-xs font-medium text-slate-400 underline-offset-4 transition-colors hover:text-[#2DD4BF] hover:underline disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    Continue as Guest
                  </button>
                </div>
              </div>

              <div className="mt-5 border-t border-[#173533] pt-4 text-xs leading-relaxed text-slate-400">
                Each account keeps its own private scan history. Guest sessions keep scans only in this browser tab. Never share your OTP, PIN, or banking password.
              </div>
            </section>
          </div>
        </div>
      </main>

      <footer className="border-t border-[#122D2B]/80 bg-[#061414]/80 py-5 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>
            <strong className="text-slate-200">ScamShield AI</strong> · Spot it. Stop it. Before it costs anything.
          </span>
          <span>Fresh personal safety workspace for every user</span>
        </div>
      </footer>
    </div>
  );
}

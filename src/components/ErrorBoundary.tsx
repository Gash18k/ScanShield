import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#101B2E] px-4 py-12 text-slate-100">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#16243D] p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/15 text-red-300">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-bold text-white">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              We hit an unexpected issue loading your workspace. Reloading the page usually resolves it right away.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#F4B83D] px-6 py-2.5 text-sm font-bold text-[#101B2E] hover:bg-[#F7C65E]"
            >
              Reload ScamShield AI
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

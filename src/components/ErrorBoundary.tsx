import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#06080D] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl bg-[#0D111A] border border-white/10 p-6 space-y-4">
            <h1 className="text-lg font-bold text-white">Wallet Sync Notice</h1>
            <p className="text-xs text-slate-400 break-words leading-relaxed">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: null })}
              className="w-full h-11 rounded-xl bg-[#0EA5E9] text-white text-sm font-semibold hover:brightness-110 transition-all"
            >
              Return to Wallet
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught application error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#06080B] text-[#F2F4F7] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl border border-[#222833] bg-[#13171E] p-8 space-y-4">
            <p className="text-sm font-medium text-[#8EB2DC] font-tabular">Something went wrong</p>
            <h1 className="font-editorial text-3xl font-semibold text-[#F2F4F7]">Unable to display this view</h1>
            <p className="text-sm leading-relaxed text-[#A8B0BE] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="neon-cta rounded-md px-5 py-2.5 text-sm font-medium cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

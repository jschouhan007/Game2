import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[JEETU ErrorBoundary]', error, info.componentStack);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#231730] p-6 text-[#fff6ed]">
          <div className="max-w-md rounded-2xl border border-[#f5b951]/50 bg-[#321f45] p-6 text-center shadow-2xl">
            <h1 className="font-display text-xl font-bold text-[#ffd166]">3D Preview Unavailable</h1>
            <p className="mt-2 text-sm text-[#fbd2e1]/90">{this.state.message}</p>
            <p className="mt-2 text-xs text-[#fff6ed]/70">
              Try reloading, enabling hardware acceleration, or switching to a WebGL2 browser.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 cursor-pointer rounded-full bg-[#e36da1] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#d4578e]"
            >
              Reload Preview
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

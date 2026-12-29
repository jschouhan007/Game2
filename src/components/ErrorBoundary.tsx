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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#efe6d5] p-6 text-[#1e242b]">
          <div className="max-w-md border border-[#b8893a]/55 bg-[#fffdf9] p-6 text-center shadow-2xl">
            <h1 className="font-display text-xl font-bold text-[#a8323e]">3D Preview Unavailable</h1>
            <p className="mt-2 text-sm text-[#1e242b]">{this.state.message}</p>
            <p className="mt-2 text-xs text-[#5d646b]">
              Try reloading once, enabling hardware acceleration, or switching to a WebGL2 browser.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 cursor-pointer bg-[#a8323e] px-5 py-2 text-sm font-semibold text-[#faf6ee] transition hover:bg-[#8d2833]"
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

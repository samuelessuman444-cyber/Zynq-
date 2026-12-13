import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', isQuotaError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let displayMessage = error.message || 'An unexpected error occurred.';
    let isQuotaError = false;

    try {
      const parsed = JSON.parse(displayMessage) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed && parsed.error) {
        if (parsed.error.includes('Quota exceeded')) {
          isQuotaError = true;
          displayMessage =
            'Daily database quota exceeded. Please try again later.';
        } else {
          displayMessage = `${parsed.error}${
            parsed.path ? ` (${parsed.operationType ?? 'operation'} on ${parsed.path})` : ''
          }`;
        }
      }
    } catch {
      if (displayMessage.includes('Quota exceeded')) {
        isQuotaError = true;
      }
    }

    return {
      hasError: true,
      message: displayMessage,
      isQuotaError,
    };
  }

  private handleWindowError = (event: ErrorEvent) => {
    const msg = String(event.message || event.error?.message || '');
    const src = String(event.filename || '');
    if (
      msg.includes('ResizeObserver') ||
      src.includes('@vite/client') ||
      /WebSocket closed without opened|vite:ws|SendBeforeConnectError|^Load failed$/i.test(msg)
    ) {
      event.preventDefault();
      return;
    }
    if (event.message) {
      console.error('ZYNQ global error:', event.error || event.message);
    }
  };

  private handleUnhandledRejection = (event: PromiseRejectionEvent) => {
    const reasonMsg = String(event.reason?.message || event.reason || '');
    const reasonStack = String(event.reason?.stack || '');
    if (
      reasonStack.includes('@vite/client') ||
      /WebSocket closed without opened|vite:ws|SendBeforeConnectError|^Load failed$|Failed to fetch|The operation was aborted|AbortError/i.test(
        reasonMsg
      )
    ) {
      event.preventDefault();
      return;
    }
    console.error('ZYNQ unhandled promise rejection:', event.reason);
  };

  componentDidMount(): void {
    window.addEventListener('error', this.handleWindowError);
    window.addEventListener('unhandledrejection', this.handleUnhandledRejection);
  }

  componentWillUnmount(): void {
    window.removeEventListener('error', this.handleWindowError);
    window.removeEventListener('unhandledrejection', this.handleUnhandledRejection);
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ZYNQ ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] bg-[#0A0A0A] text-[#F5F2EA] flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#141414] border border-[#262626] rounded-xl p-5 sm:p-6 space-y-4">
            <h1 className="text-[18px] font-heading font-bold text-[#F5F2EA]">
              Something interrupted Orbit
            </h1>
            <p className="text-[14px] text-[#A8A29E] leading-relaxed break-words">
              {this.state.message}
            </p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-lg bg-[#FF6B35] text-[#0A0A0A] text-[14px] font-semibold hover:bg-[#ff7c4d] transition-colors"
            >
              Reload ZYNQ
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

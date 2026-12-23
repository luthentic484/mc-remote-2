import React from 'react';
import { AlertTriangle, Link2, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string | number;
  compact?: boolean;
  onRetry?: () => void;
  onResetBridge?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  resetVersion: number;
  retryCount: number;
  prevResetKey?: string | number;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      resetVersion: 0,
      retryCount: 0,
      prevResetKey: props.resetKey,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      message: error?.message || 'Unexpected UI rendering error.',
    };
  }

  static getDerivedStateFromProps(
    props: ErrorBoundaryProps,
    state: ErrorBoundaryState,
  ): Partial<ErrorBoundaryState> | null {
    if (props.resetKey !== state.prevResetKey) {
      return {
        prevResetKey: props.resetKey,
        hasError: false,
        message: '',
        retryCount: 0,
        resetVersion: state.resetVersion + 1,
      };
    }
    return null;
  }

  handleRetry = () => {
    this.props.onRetry?.();
    this.setState((prev) => ({
      hasError: false,
      message: '',
      resetVersion: prev.resetVersion + 1,
      retryCount: prev.retryCount + 1,
    }));
  };

  handleRecover = () => {
    this.props.onResetBridge?.();
    this.setState((prev) => ({
      hasError: false,
      message: '',
      resetVersion: prev.resetVersion + 1,
      retryCount: 0,
    }));
  };

  render() {
    if (this.state.hasError) {
      const containerClass = this.props.compact
        ? 'w-full min-h-[340px] flex items-center justify-center p-4'
        : 'min-h-screen w-full bg-[#f4f5f2] dark:bg-[#0b0e0d] flex items-center justify-center p-4';

      return (
        <div className={containerClass} role="alert">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#151b19] border border-rose-300 dark:border-rose-500/40 p-6 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
                  Panel Render Error
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#525c57] dark:text-[#94a39c] break-words">
                  {this.state.message}
                </p>
                {this.state.retryCount > 0 && (
                  <p className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-400">
                    The view encountered the error again. Open Bridge Settings to reset the connection safely.
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={this.handleRetry}
                className="min-h-[42px] cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] hover:bg-[#e8ebe4] dark:bg-[#1b2320] dark:hover:bg-[#232d29] px-4 py-2 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Retry View</span>
              </button>
              <button
                type="button"
                onClick={this.handleRecover}
                className="min-h-[42px] cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 px-4 py-2 text-xs font-bold text-white dark:text-[#0b0e0d] transition-colors"
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>Open Bridge Settings</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return <React.Fragment key={this.state.resetVersion}>{this.props.children}</React.Fragment>;
  }
}

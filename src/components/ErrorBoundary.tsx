import React from 'react';
import { AlertTriangle, Link2, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  onResetBridge?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected UI rendering error.',
    };
  }

  handleRecover = () => {
    this.setState({ hasError: false, message: '' });
    this.props.onResetBridge?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#f4f5f2] dark:bg-[#0b0e0d] flex items-center justify-center p-4">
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
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-4 py-2 text-xs font-semibold text-[#141816] dark:text-[#eef2f0]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Retry View</span>
              </button>
              <button
                type="button"
                onClick={this.handleRecover}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 dark:bg-teal-500 px-4 py-2 text-xs font-bold text-white dark:text-[#0b0e0d]"
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>Open Bridge Settings</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

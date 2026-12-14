import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex items-center justify-center gap-2 rounded-xl border border-teal-700/25 dark:border-teal-400/30 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25 transition-colors whitespace-nowrap ${
          compact ? 'px-3 py-2 text-xs font-semibold w-full min-h-[40px]' : 'px-4 py-2.5 text-sm font-semibold min-h-[44px]'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center justify-center gap-2 rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#141816] dark:text-[#eef2f0] hover:border-teal-600/40 transition-colors whitespace-nowrap ${
            compact ? 'px-3 py-2 text-xs font-semibold w-full min-h-[40px]' : 'px-4 py-2.5 text-sm font-semibold min-h-[44px]'
          }`}
        >
          <Smartphone className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
          <span>Add to Home</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            data-swipe-ignore="true"
            className="mc-anim-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="mc-anim-modal w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 id="ios-install-title" className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
                  Install on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close iOS install instructions"
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[#525c57] dark:text-[#94a39c] hover:bg-[#eceee9] dark:hover:bg-[#1b2320]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-[#525c57] dark:text-[#94a39c] list-decimal list-inside">
                <li>
                  Tap the <strong className="text-[#141816] dark:text-white">Share</strong> button in Safari.
                </li>
                <li>
                  Tap <strong className="text-[#141816] dark:text-white">Add to Home Screen</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-teal-700 dark:bg-teal-500 py-2.5 text-sm font-semibold text-white dark:text-[#0b0e0d] hover:bg-teal-800 dark:hover:bg-teal-400 transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

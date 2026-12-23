import React from 'react';
import { RefreshCw } from 'lucide-react';

export const FIELD_CLASS =
  'w-full min-h-[46px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] px-3.5 py-2.5 text-sm text-[#141816] dark:text-white focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20';

export const LABEL_CLASS =
  'block text-xs sm:text-sm font-semibold text-[#141816] dark:text-[#eef2f0] mb-1.5';

interface AdminOnlyCardProps {
  title: string;
  description: string;
}

export const AdminOnlyCard: React.FC<AdminOnlyCardProps> = ({ title, description }) => (
  <div className="rounded-2xl border border-sky-700/25 dark:border-sky-400/35 bg-sky-50 dark:bg-sky-500/10 p-6 text-center space-y-2">
    <div className="text-base font-bold text-sky-900 dark:text-sky-200">{title}</div>
    <p className="text-xs sm:text-sm text-sky-800/80 dark:text-sky-300/80 max-w-md mx-auto">
      {description}
    </p>
  </div>
);

interface SettingsLoadGateProps {
  loading: boolean;
  onReload: () => void;
  label?: string;
}

export const SettingsLoadGate: React.FC<SettingsLoadGateProps> = ({
  loading,
  onReload,
  label = 'server settings',
}) => {
  if (loading) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-8 text-center text-sm text-[#525c57] dark:text-[#94a39c]">
        Loading {label}...
      </div>
    );
  }
  return (
    <div className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-8 text-center space-y-3">
      <p className="text-sm text-[#141816] dark:text-[#eef2f0]">Unable to load {label}.</p>
      <button
        type="button"
        onClick={onReload}
        className="mc-btn-sheen min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-600 px-4 py-2 text-xs font-bold text-white"
      >
        <RefreshCw className="h-4 w-4" />
        <span>Retry</span>
      </button>
    </div>
  );
};

interface SwitchCardProps {
  label: string;
  hint: string;
  checked: boolean;
  onToggle: () => void;
}

export const SwitchCard: React.FC<SwitchCardProps> = ({ label, hint, checked, onToggle }) => {
  const [interacted, setInteracted] = React.useState(false);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => {
        setInteracted(true);
        onToggle();
      }}
      className={`min-h-[60px] text-left flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
        checked
          ? 'border-teal-700/35 dark:border-teal-400/35 bg-teal-50/60 dark:bg-teal-500/10'
          : 'border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] hover:border-[#cfd4cb] dark:hover:border-[#323e39]'
      }`}
    >
      <div className="min-w-0">
        <div className="text-sm font-bold text-[#141816] dark:text-white">{label}</div>
        <div className="text-xs text-[#525c57] dark:text-[#94a39c] mt-0.5 leading-snug">{hint}</div>
      </div>

      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ${
          checked ? 'bg-teal-700 dark:bg-teal-500' : 'bg-[#cfd4cb] dark:bg-[#2a3530]'
        }`}
      >
        <span
          className={`mc-toggle-thumb inline-block h-4.5 w-4.5 rounded-full bg-white shadow will-change-transform ${
            interacted
              ? checked
                ? 'mc-toggle-thumb-on'
                : 'mc-toggle-thumb-off'
              : checked
                ? 'translate-x-5.5'
                : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  );
};

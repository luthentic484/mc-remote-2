import React from 'react';
import {
  Eye,
  HardDriveDownload,
  Link2,
  Moon,
  Play,
  PowerOff,
  RotateCw,
  Save,
  Square,
  Sun,
} from 'lucide-react';
import type { ActionName, ConnectionMode, ServerState } from '../types/server';
import type { ThemeMode } from '../hooks/useTheme';

interface TopActionBarProps {
  state: ServerState;
  mode: ConnectionMode;
  theme: ThemeMode;
  onToggleTheme: () => void;
  busyAction: ActionName | null;
  onAction: (action: ActionName) => void;
  onOpenBridge: () => void;
}

export const TopActionBar: React.FC<TopActionBarProps> = ({
  state,
  mode,
  theme,
  onToggleTheme,
  busyAction,
  onAction,
  onOpenBridge,
}) => {
  const javaOnline = state.status === 'ONLINE';
  const javaBooting = state.status === 'BOOTING';
  const bedrockOnline = state.bedrock_state === 'NetherNet Online';
  const playitOnline = state.playit_state === 'Connected';
  const watchdogActive = state.auto_backup || state.status === 'ONLINE';
  const isViewer = state.role === 'viewer';

  const statusDot =
    javaOnline
      ? 'bg-emerald-600 dark:bg-emerald-400'
      : javaBooting
        ? 'bg-amber-500 dark:bg-amber-400'
        : 'bg-rose-600 dark:bg-rose-400';

  const serviceBadge = (label: string, value: string, ok: boolean, warn = false) => {
    const dot = ok
      ? 'bg-emerald-600 dark:bg-emerald-400'
      : warn
        ? 'bg-amber-500 dark:bg-amber-400'
        : 'bg-rose-600 dark:bg-rose-400';
    return (
      <div className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap">
        <span className={`h-2 w-2 rounded-full shrink-0 ${dot}`} />
        <span className="font-semibold text-[#141816] dark:text-[#eef2f0]">{label}</span>
        <span className="font-mono text-[#525c57] dark:text-[#94a39c]">{value}</span>
      </div>
    );
  };

  return (
    <>
      {/* Slim Sticky Mobile Header (<841px) + Clean Desktop Top Bar (>=841px) */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#111614]/95 backdrop-blur-md border-b border-[#e2e5df] dark:border-[#232c28] px-4 sm:px-6 h-13 min-[841px]:h-auto min-[841px]:py-3 flex items-center justify-between gap-4">
        {/* Mobile Brand + Live Status */}
        <div className="flex min-[841px]:hidden items-center justify-between w-full gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${statusDot}`} />
            <span className="text-sm font-bold text-[#141816] dark:text-[#eef2f0] whitespace-nowrap">
              MC 26.3
            </span>
            <span className="text-xs font-mono font-semibold text-[#525c57] dark:text-[#94a39c] whitespace-nowrap">
              {state.status} · {state.online}/{state.max}
            </span>
            {mode === 'demo' && (
              <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                Demo
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c]"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onOpenBridge}
              aria-label="Open Bridge Settings"
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#1b2320] px-3 py-1.5 text-xs font-semibold text-[#141816] dark:text-[#eef2f0]"
            >
              <Link2 className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
              <span>Bridge</span>
            </button>
          </div>
        </div>

        {/* Desktop Unboxed Service Telemetry + Action Buttons */}
        <div className="hidden min-[841px]:flex flex-wrap items-center justify-between gap-4 w-full">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            {serviceBadge('Java', javaOnline ? String(state.port) : state.status, javaOnline, javaBooting)}
            {serviceBadge(
              'Bedrock',
              bedrockOnline ? 'NetherNet' : state.bedrock_state,
              bedrockOnline,
              state.bedrock_state === 'Booting...' || state.bedrock_state === 'No NXS Link',
            )}
            {serviceBadge(
              'Playit',
              playitOnline ? `${state.tunnels} tunnels` : state.playit_state,
              playitOnline,
              state.playit_state === 'Reconnecting' || state.playit_state === 'Starting',
            )}
            {serviceBadge('Watchdog', watchdogActive ? 'Active' : 'Idle', watchdogActive, !watchdogActive)}
          </div>

          {isViewer ? (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-sky-700/25 dark:border-sky-400/35 bg-sky-50 dark:bg-sky-500/15 px-3.5 py-1.5 text-xs font-bold text-sky-800 dark:text-sky-300">
              <Eye className="h-3.5 w-3.5" />
              <span>Read-Only Friend Mode</span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onAction('start')}
                disabled={busyAction !== null}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 dark:bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-white dark:text-[#0b0e0d] hover:bg-emerald-800 dark:hover:bg-emerald-400 active:scale-[0.98] transition-all whitespace-nowrap disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5 shrink-0" />
                <span>Start</span>
              </button>

              <button
                type="button"
                onClick={() => onAction('restart')}
                disabled={busyAction !== null}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-sky-700/25 dark:border-sky-400/35 bg-sky-50 dark:bg-sky-500/15 px-3.5 py-1.5 text-xs font-bold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-500/25 active:scale-[0.98] transition-all whitespace-nowrap disabled:opacity-50"
              >
                <RotateCw className={`h-3.5 w-3.5 shrink-0 ${busyAction === 'restart' ? 'animate-spin' : ''}`} />
                <span>Restart</span>
              </button>

              <button
                type="button"
                onClick={() => onAction('stop')}
                disabled={busyAction !== null}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-amber-700/25 dark:border-amber-400/35 bg-amber-50 dark:bg-amber-500/15 px-3.5 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/25 active:scale-[0.98] transition-all whitespace-nowrap disabled:opacity-50"
              >
                <Square className="h-3.5 w-3.5 shrink-0" />
                <span>Stop</span>
              </button>

              <button
                type="button"
                onClick={() => onAction('backup')}
                disabled={busyAction !== null}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 px-3.5 py-1.5 text-xs font-bold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25 active:scale-[0.98] transition-all whitespace-nowrap disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5 shrink-0" />
                <span>Save</span>
              </button>

              <button
                type="button"
                onClick={() => onAction('stop_sync')}
                disabled={busyAction !== null}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-rose-700/25 dark:border-rose-400/35 bg-rose-50 dark:bg-rose-500/15 px-3.5 py-1.5 text-xs font-bold text-rose-800 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/25 active:scale-[0.98] transition-all whitespace-nowrap disabled:opacity-50"
              >
                {busyAction === 'stop_sync' ? (
                  <HardDriveDownload className="h-3.5 w-3.5 shrink-0 animate-pulse" />
                ) : (
                  <PowerOff className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>Stop &amp; Sync</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Mobile In-Flow Power & Service Bar (never eats sticky viewport space, huge 44px touch targets) */}
      <div className="min-[841px]:hidden bg-white dark:bg-[#151b19] border-b border-[#e2e5df] dark:border-[#232c28] px-4 py-3 space-y-3">
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
          {serviceBadge('Java', javaOnline ? String(state.port) : state.status, javaOnline, javaBooting)}
          {serviceBadge(
            'Bedrock',
            bedrockOnline ? 'NetherNet' : state.bedrock_state,
            bedrockOnline,
            state.bedrock_state === 'Booting...' || state.bedrock_state === 'No NXS Link',
          )}
          {serviceBadge(
            'Playit',
            playitOnline ? `${state.tunnels} tunnels` : state.playit_state,
            playitOnline,
            state.playit_state === 'Reconnecting' || state.playit_state === 'Starting',
          )}
          {serviceBadge('Watchdog', watchdogActive ? 'Active' : 'Idle', watchdogActive, !watchdogActive)}
        </div>

        {isViewer ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-sky-700/25 dark:border-sky-400/35 bg-sky-50 dark:bg-sky-500/15 px-3 py-2 text-xs font-bold text-sky-800 dark:text-sky-300">
            <Eye className="h-4 w-4" />
            <span>Read-Only Friend Mode — Power Controls Hidden</span>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onAction('start')}
                disabled={busyAction !== null}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 dark:bg-emerald-500 px-3 py-2 text-xs font-bold text-white dark:text-[#0b0e0d] active:scale-[0.98] transition-all disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5 shrink-0" />
                <span>Start</span>
              </button>

              <button
                type="button"
                onClick={() => onAction('restart')}
                disabled={busyAction !== null}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-700/25 dark:border-sky-400/35 bg-sky-50 dark:bg-sky-500/15 px-3 py-2 text-xs font-bold text-sky-800 dark:text-sky-300 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                <RotateCw className={`h-3.5 w-3.5 shrink-0 ${busyAction === 'restart' ? 'animate-spin' : ''}`} />
                <span>Restart</span>
              </button>

              <button
                type="button"
                onClick={() => onAction('stop')}
                disabled={busyAction !== null}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-700/25 dark:border-amber-400/35 bg-amber-50 dark:bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-800 dark:text-amber-300 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                <Square className="h-3.5 w-3.5 shrink-0" />
                <span>Stop</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onAction('backup')}
                disabled={busyAction !== null}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 px-3 py-2 text-xs font-bold text-teal-800 dark:text-teal-300 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5 shrink-0" />
                <span>Save World</span>
              </button>

              <button
                type="button"
                onClick={() => onAction('stop_sync')}
                disabled={busyAction !== null}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-700/25 dark:border-rose-400/35 bg-rose-50 dark:bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-800 dark:text-rose-300 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {busyAction === 'stop_sync' ? (
                  <HardDriveDownload className="h-3.5 w-3.5 shrink-0 animate-pulse" />
                ) : (
                  <PowerOff className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>Stop &amp; Sync</span>
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
};

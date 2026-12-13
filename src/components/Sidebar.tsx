import React from 'react';
import {
  Activity,
  ArchiveRestore,
  Boxes,
  Link2,
  Moon,
  RefreshCw,
  Sliders,
  Sun,
  Terminal,
  Users,
} from 'lucide-react';
import type { ConnectionMode, ServerState, TabId } from '../types/server';
import type { ThemeMode } from '../hooks/useTheme';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  state: ServerState;
  mode: ConnectionMode;
  theme: ThemeMode;
  onToggleTheme: () => void;
  hasGist: boolean;
  relinking: boolean;
  onRelink: () => void;
  onOpenBridge: () => void;
}

export const NAV_ITEMS: {
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'console', label: 'Console', icon: Terminal },
  { id: 'health', label: 'Health', icon: Activity },
  { id: 'players', label: 'Players', icon: Users },
  { id: 'mods', label: 'Mods & Net', icon: Boxes },
  { id: 'settings', label: 'Settings', icon: Sliders },
  { id: 'backups', label: 'Backups', icon: ArchiveRestore },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  state,
  mode,
  theme,
  onToggleTheme,
  hasGist,
  relinking,
  onRelink,
  onOpenBridge,
}) => {
  const statusDotClass =
    state.status === 'ONLINE'
      ? 'bg-emerald-600 dark:bg-emerald-400'
      : state.status === 'BOOTING'
        ? 'bg-amber-500 dark:bg-amber-400'
        : 'bg-rose-600 dark:bg-rose-400';

  const statusTextClass =
    state.status === 'ONLINE'
      ? 'text-emerald-700 dark:text-emerald-400'
      : state.status === 'BOOTING'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-rose-700 dark:text-rose-400';

  return (
    <aside className="hidden min-[841px]:flex w-[240px] shrink-0 flex-col bg-white dark:bg-[#111614] border-r border-[#e2e5df] dark:border-[#232c28] min-h-screen sticky top-0 max-h-screen">
      {/* Brand header */}
      <div className="px-4 pt-5 pb-4 border-b border-[#e2e5df] dark:border-[#232c28]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 dark:bg-teal-500 text-white dark:text-[#0b0e0d]">
              <Terminal className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight text-[#141816] dark:text-[#eef2f0] truncate">
                MC 26.3 Panel
              </div>
              <div className="text-[11px] font-medium text-[#525c57] dark:text-[#94a39c] truncate">
                {mode === 'demo' ? 'Demo Mode' : 'Fabric · Crossplay'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white transition-colors"
          >
            {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
          </button>
        </div>

        {/* Live mini server status card */}
        <div className="mt-4 rounded-xl bg-[#f4f5f2] dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                {state.status !== 'OFFLINE' && (
                  <span
                    className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-70 ${statusDotClass}`}
                  />
                )}
                <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${statusDotClass}`} />
              </span>
              <span className={`text-xs font-bold tracking-wide ${statusTextClass}`}>
                {state.status}
              </span>
            </div>
            <span className="text-xs font-mono font-semibold tabular-nums text-[#141816] dark:text-[#eef2f0]">
              {state.online}/{state.max}
            </span>
          </div>
          <div className="mt-1.5 text-[11px] font-mono tabular-nums text-[#525c57] dark:text-[#94a39c] truncate">
            Java {state.port} · PE {state.bedrock_port}
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav aria-label="Server sections" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full min-h-[42px] flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                active
                  ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300 font-semibold border border-teal-700/20 dark:border-teal-400/30'
                  : 'text-[#525c57] dark:text-[#94a39c] font-medium hover:bg-[#f4f5f2] dark:hover:bg-[#151b19] hover:text-[#141816] dark:hover:text-[#eef2f0] border border-transparent'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? 'text-teal-700 dark:text-teal-400' : 'text-[#525c57] dark:text-[#94a39c]'
                }`}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Bridge & PWA controls */}
      <div className="p-3.5 border-t border-[#e2e5df] dark:border-[#232c28] space-y-2">
        <PWAInstallButton compact />
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onRelink}
            disabled={!hasGist || relinking}
            title={hasGist ? 'Re-fetch Gist endpoint' : 'Available when connected via Secret Gist'}
            className="min-h-[38px] flex items-center justify-center gap-1.5 rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#151b19] px-2.5 py-2 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#1b2320] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${relinking ? 'animate-spin' : ''}`} />
            <span>Re-link</span>
          </button>
          <button
            type="button"
            onClick={onOpenBridge}
            className="min-h-[38px] flex items-center justify-center gap-1.5 rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#151b19] px-2.5 py-2 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#1b2320] transition-colors whitespace-nowrap"
          >
            <Link2 className="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" />
            <span>Bridge</span>
          </button>
        </div>
      </div>
    </aside>
  );
};

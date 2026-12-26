import React, { useState } from 'react';
import { SERVER_ADDRESSES } from '../utils/serverAddresses';
import {
  Link2,
  Lock,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Sun,
} from 'lucide-react';
import type { ConnectionMode, ServerState, TabId } from '../types/server';
import type { ThemeMode } from '../hooks/useTheme';
import { formatMetric } from '../utils/consoleFormat';
import { formatIstDateTime } from '../utils/istTime';
import { getVisibleNavItems } from '../utils/navConfig';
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
  onLockConsole?: () => void;
}

const SIDEBAR_COLLAPSED_KEY = 'mc263_sidebar_collapsed_v1';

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
  onLockConsole,
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? '1' : '0');
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  };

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
    <aside
      aria-label="Desktop navigation sidebar"
      className={`hidden min-[841px]:flex h-full shrink-0 flex-col bg-white dark:bg-[#111614] border-r border-[#e2e5df] dark:border-[#232c28] overflow-hidden transition-[width] duration-300 mc-spring-transition select-none ${
        collapsed ? 'w-[74px]' : 'w-[244px]'
      }`}
    >
      {/* Brand + Collapse Control */}
      <div className="px-3 pt-4 pb-3 border-b border-[#e2e5df] dark:border-[#232c28] shrink-0">
        {collapsed ? (
          <div className="flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              title="Server Overview & About"
              aria-label="Server Overview"
              className="flex h-10 w-10 items-center justify-center rounded-xl overflow-hidden border border-black/10 dark:border-white/15 hover:brightness-105 transition-all"
            >
              <img
                src="./pwa-192x192.png"
                onError={(e) => {
                  e.currentTarget.src = './icon.svg';
                }}
                alt="MC 26.3 Server"
                className="h-full w-full object-cover"
              />
            </button>
            <button
              type="button"
              onClick={toggleCollapsed}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white transition-all"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
            <div
              title={`${state.status} · ${state.online}/${state.max} players · Java ${SERVER_ADDRESSES.javaHost} · PE ${SERVER_ADDRESSES.bedrockAddress}`}
              className="w-full flex flex-col items-center justify-center rounded-xl bg-[#f4f5f2] dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] py-1.5"
            >
              <span className="relative flex h-2.5 w-2.5">
                {state.status !== 'OFFLINE' && (
                  <span
                    className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-70 ${statusDotClass}`}
                  />
                )}
                <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${statusDotClass}`} />
              </span>
              <span className="mt-1 text-[10px] font-mono font-bold tabular-nums text-[#141816] dark:text-[#eef2f0]">
                {state.online}/{state.max}
              </span>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={() => onSelectTab('home')}
                title="View Server Overview & About page"
                aria-label="Go to Server Overview page"
                className="flex items-center gap-2.5 min-w-0 text-left rounded-xl p-0.5 -m-0.5 hover:bg-[#f4f5f2] dark:hover:bg-[#1a221f] transition-colors"
              >
                <img
                  src="./pwa-192x192.png"
                  onError={(e) => {
                    e.currentTarget.src = './icon.svg';
                  }}
                  alt="MC 26.3 Server"
                  className="h-9 w-9 shrink-0 rounded-xl object-cover border border-black/10 dark:border-white/10 shadow-xs"
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold tracking-tight text-[#141816] dark:text-[#eef2f0] truncate">
                    MC 26.3 SMP
                  </div>
                  <div className="text-[11px] font-medium text-[#525c57] dark:text-[#94a39c] truncate">
                    {activeTab === 'home' ? 'Overview · About' : mode === 'demo' ? 'Crossplay World' : 'Fabric · Crossplay'}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onToggleTheme}
                  title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
                  aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white transition-colors"
                >
                  {theme === 'light' ? (
                    <Moon key="moon" className="h-3.5 w-3.5 mc-icon-swap" />
                  ) : (
                    <Sun key="sun" className="h-3.5 w-3.5 mc-icon-swap" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={toggleCollapsed}
                  title="Collapse sidebar"
                  aria-label="Collapse sidebar"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white transition-colors"
                >
                  <PanelLeftClose className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Live mini server status card */}
            <div className="mt-3 rounded-xl bg-[#f4f5f2] dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-2.5 space-y-1">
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
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#525c57] dark:text-[#94a39c]">
                <span className="truncate" title={`Java: ${SERVER_ADDRESSES.javaHost} | Bedrock: ${SERVER_ADDRESSES.bedrockAddress} (${SERVER_ADDRESSES.bedrockFallbackAddress})`}>
                  {SERVER_ADDRESSES.javaHost}
                </span>
                <span className="shrink-0 font-semibold text-[#141816] dark:text-[#eef2f0]">
                  {formatMetric(state.tps, 1)} TPS
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Main Navigation with Gliding Active Highlight (admin-only items hidden for viewers) */}
      <nav aria-label="Server sections" className="flex-1 overflow-y-auto px-2.5 py-3 select-none">
        {(() => {
          const visibleItems = getVisibleNavItems(state.role);
          const activeIndex = visibleItems.findIndex((it) => it.id === activeTab);
          const itemStep = collapsed ? 48 : 52;
          return (
            <div className="relative flex flex-col gap-1">
              {activeIndex >= 0 && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-0 rounded-xl bg-teal-50/95 dark:bg-teal-500/14 border border-teal-700/15 dark:border-teal-400/25 transition-transform duration-300 mc-spring-transition ${
                    collapsed ? 'left-1/2 -ml-[22px] w-11 h-11' : 'inset-x-0 h-[48px]'
                  }`}
                  style={{
                    transform: `translate3d(0, ${activeIndex * itemStep}px, 0)`,
                  }}
                />
              )}
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTab(item.id)}
                    title={collapsed ? `${item.label} — ${item.subtitle}` : undefined}
                    aria-label={item.label}
                    aria-current={active ? 'page' : undefined}
                    className={`mc-nav-item relative z-10 flex items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                      collapsed
                        ? 'w-11 h-11 mx-auto justify-center px-0'
                        : 'w-full h-[48px] justify-start gap-2.5 px-2.5 py-2'
                    } ${
                      active
                        ? 'text-teal-900 dark:text-teal-200'
                        : 'text-[#525c57] dark:text-[#94a39c] hover:bg-[#f4f5f2]/80 dark:hover:bg-[#171f1c]/80 hover:text-[#141816] dark:hover:text-[#eef2f0]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`mc-nav-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          active
                            ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-[#0b0e0d] scale-100'
                            : 'text-[#525c57] dark:text-[#8ea198] scale-95'
                        }`}
                      >
                        <Icon className="h-[17px] w-[17px]" />
                      </span>
                      {!collapsed && (
                        <span className="min-w-0 text-left">
                          <span className={`block text-[13px] leading-tight truncate ${active ? 'font-bold' : 'font-semibold'}`}>
                            {item.label}
                          </span>
                          <span className="block text-[10.5px] opacity-70 leading-tight mt-0.5 truncate">
                            {item.subtitle}
                          </span>
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })()}
      </nav>

      {/* Bottom Summary & Bridge Controls */}
      <div className="p-2.5 border-t border-[#e2e5df] dark:border-[#232c28] shrink-0 space-y-2">
        {collapsed ? (
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              className="w-11 h-10 flex items-center justify-center rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#151b19] text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white transition-colors"
            >
              {theme === 'light' ? (
                <Moon key="moon-c" className="h-4 w-4 mc-icon-swap" />
              ) : (
                <Sun key="sun-c" className="h-4 w-4 mc-icon-swap" />
              )}
            </button>
            {state.role !== 'viewer' && (
              <>
                <button
                  type="button"
                  onClick={onRelink}
                  disabled={!hasGist || relinking}
                  title={hasGist ? 'Re-fetch Gist endpoint' : 'Available when connected via Secret Gist'}
                  aria-label="Re-link bridge"
                  className="w-11 h-10 flex items-center justify-center rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#151b19] text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#1b2320] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                >
                  <RefreshCw className={`h-4 w-4 ${relinking ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={onOpenBridge}
                  title="Open Bridge Settings"
                  aria-label="Bridge Settings"
                  className="w-11 h-10 flex items-center justify-center rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#151b19] text-teal-700 dark:text-teal-400 hover:bg-[#eceee9] dark:hover:bg-[#1b2320] transition-colors"
                >
                  <Link2 className="h-4 w-4" />
                </button>
              </>
            )}
            {onLockConsole && (
              <button
                type="button"
                onClick={onLockConsole}
                title="Lock Console Session"
                aria-label="Lock Console Session"
                className="w-11 h-10 flex items-center justify-center rounded-xl border border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/20 transition-colors"
              >
                <Lock className="h-4 w-4" />
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="rounded-xl bg-[#f4f5f2] dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] px-3 py-2 text-[11px] font-mono tabular-nums space-y-0.5 text-[#525c57] dark:text-[#94a39c]">
              <div className="flex items-center justify-between">
                <span>RAM</span>
                <span className="font-semibold text-[#141816] dark:text-[#eef2f0]">
                  {state.vm_pct.toFixed(0)}% ({state.vm_used.toFixed(1)}G)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Uptime</span>
                <span className="font-semibold text-[#141816] dark:text-[#eef2f0] truncate ml-2">
                  {state.uptime}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Sync</span>
                <span className="truncate ml-2">
                  {formatIstDateTime(state.last_sync, { includeSeconds: false })}
                </span>
              </div>
            </div>

            <PWAInstallButton compact />

            {state.role !== 'viewer' && (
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
            )}
            {onLockConsole && (
              <button
                type="button"
                onClick={onLockConsole}
                className="w-full min-h-[36px] flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 px-2.5 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/20 transition-colors"
              >
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>Lock Console</span>
              </button>
            )}
          </>
        )}
      </div>
    </aside>
  );
};

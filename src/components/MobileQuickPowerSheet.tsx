import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bell,
  Check,
  Copy,
  HardDriveDownload,
  Home,
  Link2,
  Lock,
  MessageCircle,
  Moon,
  Play,
  Power,
  PowerOff,
  RefreshCw,
  RotateCw,
  Save,
  Search,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import type { ActionName, ConnectionMode, ServerState, TabId } from '../types/server';
import type { ThemeMode } from '../hooks/useTheme';
import { formatMetric, getRamBarTone, getTpsColorClass } from '../utils/consoleFormat';
import { getVisibleNavItems } from '../utils/navConfig';
import { SERVER_ADDRESSES } from '../utils/serverAddresses';
import {
  detectSwipeAxisLock,
  evaluateSheetDismiss,
  type SwipeAxisLock,
} from '../utils/swipeGestures';
import { ConfirmModal } from './ConfirmModal';
import { PWAInstallButton } from './PWAInstallButton';

interface MobileQuickPowerSheetProps {
  open: boolean;
  onClose: () => void;
  state: ServerState;
  mode: ConnectionMode;
  theme: ThemeMode;
  onToggleTheme: () => void;
  busyAction: ActionName | null;
  onAction: (action: ActionName, cmd?: string) => Promise<void> | void;
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenChat: () => void;
  onOpenNotifications?: () => void;
  unreadAlertCount?: number;
  onOpenPalette?: () => void;
  hasGist?: boolean;
  relinking?: boolean;
  onRelink?: () => void;
  onOpenBridge: () => void;
  onLockConsole?: () => void;
}

const QUICK_CMDS = [
  'list',
  'tps',
  'save-all flush',
  'seed',
  'spark tps',
  'geyser reload',
] as const;

export const MobileQuickPowerSheet: React.FC<MobileQuickPowerSheetProps> = ({
  open,
  onClose,
  state,
  mode,
  theme,
  onToggleTheme,
  busyAction,
  onAction,
  activeTab,
  onSelectTab,
  onOpenChat,
  onOpenNotifications,
  unreadAlertCount = 0,
  onOpenPalette,
  hasGist = false,
  relinking = false,
  onRelink,
  onOpenBridge,
  onLockConsole,
}) => {
  const [copiedIp, setCopiedIp] = useState<'java' | 'bedrock' | 'fallback' | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<'stop' | 'stop_sync' | null>(null);
  const [dragY, setDragY] = useState(0);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    lastY: number;
    lastTime: number;
    velY: number;
    lock: SwipeAxisLock;
  } | null>(null);

  useEffect(() => {
    if (!open) {
      setDragY(0);
      dragRef.current = null;
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const isViewer = state.role === 'viewer';
  const javaOnline = state.status === 'ONLINE';
  const javaBooting = state.status === 'BOOTING';
  const bedrockOnline = state.bedrock_state === 'NetherNet Online';
  const playitOnline = state.playit_state === 'Connected';
  const watchdogActive = state.auto_backup || state.status === 'ONLINE';
  const ramTone = getRamBarTone(state.vm_pct);
  const visibleTabs = getVisibleNavItems(state.role);

  const handleCopyIp = async (value: string, key: 'java' | 'bedrock' | 'fallback') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedIp(key);
      window.setTimeout(() => setCopiedIp((c) => (c === key ? null : c)), 1400);
    } catch {
      // ignore clipboard errors
    }
  };

  const getTabMeta = (id: TabId): string => {
    switch (id) {
      case 'console':
        return `${state.logs?.err ?? 0} err`;
      case 'health':
        return `${formatMetric(state.tps, 1)} TPS`;
      case 'map':
        return '3D / 2D';
      case 'players':
        return `${state.online}/${state.max} on`;
      case 'server':
        return `${state.playit_state === 'Connected' ? `${state.tunnels}T` : 'Config'}`;
      case 'backups':
        return `${state.fast_backup_min ?? 5}m / ${state.hourly_backup_min ?? 60}m`;
      default:
        return '';
    }
  };

  const statusTone = javaOnline
    ? 'bg-emerald-500'
    : javaBooting
      ? 'bg-amber-500'
      : 'bg-rose-500';

  const statusTextTone = javaOnline
    ? 'text-emerald-700 dark:text-emerald-400'
    : javaBooting
      ? 'text-amber-700 dark:text-amber-400'
      : 'text-rose-700 dark:text-rose-400';

  const onHeaderTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    dragRef.current = {
      startX: t.clientX,
      startY: t.clientY,
      lastY: t.clientY,
      lastTime: performance.now(),
      velY: 0,
      lock: 'pending',
    };
  };

  const onHeaderTouchMove = (e: React.TouchEvent) => {
    const st = dragRef.current;
    if (!st || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - st.startX;
    const dy = t.clientY - st.startY;
    if (st.lock === 'pending') {
      if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
      st.lock = detectSwipeAxisLock(dy, dx, 6);
    }
    if (st.lock !== 'horizontal') return;
    const now = performance.now();
    const dt = Math.max(8, now - st.lastTime);
    st.velY = (t.clientY - st.lastY) / dt;
    st.lastY = t.clientY;
    st.lastTime = now;
    if (dy > 0) setDragY(Math.round(dy));
  };

  const onHeaderTouchEnd = () => {
    const st = dragRef.current;
    dragRef.current = null;
    if (!st) {
      setDragY(0);
      return;
    }
    const res = evaluateSheetDismiss(st.lastY - st.startY, st.velY, 85);
    setDragY(0);
    if (st.lock === 'horizontal' && res.dismiss) {
      onClose();
    }
  };

  const sheetNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick server controls and menu"
      data-swipe-ignore="true"
      onClick={onClose}
      style={{ backgroundColor: `rgba(0, 0, 0, ${Math.max(0.15, 0.56 - dragY / 560).toFixed(3)})` }}
      className="min-[841px]:hidden fixed inset-0 z-[85] flex flex-col justify-end backdrop-blur-[3px] mc-anim-backdrop"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={dragY > 0 ? { transform: `translate3d(0, ${dragY}px, 0)` } : undefined}
        className={`relative w-full max-h-[88dvh] rounded-t-3xl bg-[#f7f8f6] dark:bg-[#0e1412] border-t border-[#dfe3dc] dark:border-[#23302c] shadow-[0_-18px_48px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden ${
          dragY > 0 ? 'transition-none' : 'mc-sheet-spring-in'
        }`}
      >
        {/* Drag Header */}
        <div
          onTouchStart={onHeaderTouchStart}
          onTouchMove={onHeaderTouchMove}
          onTouchEnd={onHeaderTouchEnd}
          onTouchCancel={onHeaderTouchEnd}
          className="shrink-0 bg-white dark:bg-[#111917] border-b border-[#e2e5df] dark:border-[#1f2c28] px-4 pt-2 pb-3 touch-none"
        >
          <div
            aria-hidden="true"
            className="mx-auto h-1 w-10 rounded-full bg-[#cfd4cc] dark:bg-[#2e3e39] mb-2.5"
          />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700/12 dark:bg-teal-400/18 text-teal-700 dark:text-teal-300">
                <Zap className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-[#141816] dark:text-[#eef2f0]">
                    Control Hub
                  </span>
                  <span className={`inline-flex items-center gap-1 text-[11px] font-mono font-bold ${statusTextTone}`}>
                    <span className={`h-2 w-2 rounded-full ${statusTone} ${state.status !== 'OFFLINE' ? 'animate-pulse' : ''}`} />
                    {state.status}
                  </span>
                </div>
                <div className="text-[11px] font-mono text-[#525c57] dark:text-[#8ea198] truncate">
                  {state.online}/{state.max} players · {formatMetric(state.tps, 1)} TPS · {state.uptime}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close control hub"
              className="h-9 w-9 flex items-center justify-center rounded-xl border border-[#e2e5df] dark:border-[#24322e] bg-[#f4f5f2] dark:bg-[#17221f] text-[#525c57] dark:text-[#94a39c]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-4">
          {/* Live Service & RAM Strip */}
          <div className="rounded-2xl bg-white dark:bg-[#131b19] border border-[#e2e5df] dark:border-[#222d29] p-3 space-y-2.5">
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11.5px]">
              {[
                { label: 'Java', val: javaOnline ? `:${state.port}` : state.status, ok: javaOnline, warn: javaBooting },
                { label: 'Bedrock', val: bedrockOnline ? 'Online' : state.bedrock_state, ok: bedrockOnline, warn: false },
                { label: 'Playit', val: playitOnline ? `${state.tunnels} tunnels` : state.playit_state, ok: playitOnline, warn: false },
                { label: 'Watchdog', val: watchdogActive ? 'Active' : 'Idle', ok: watchdogActive, warn: !watchdogActive },
              ].map((svc) => (
                <div key={svc.label} className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#141816] dark:text-[#eef2f0]">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        svc.ok ? 'bg-emerald-500' : svc.warn ? 'bg-amber-500' : 'bg-rose-500'
                      }`}
                    />
                    {svc.label}
                  </span>
                  <span className="font-mono text-[10.5px] text-[#525c57] dark:text-[#8ea198] truncate">
                    {svc.val}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[#e2e5df] dark:border-[#222d29] space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-[#525c57] dark:text-[#8ea198]">
                  TPS <strong className={getTpsColorClass(state.tps)}>{formatMetric(state.tps, 1)}</strong> ·{' '}
                  World <strong className="text-[#141816] dark:text-[#eef2f0]">{state.world_mb.toFixed(0)}MB</strong>
                </span>
                <span className={`font-bold ${ramTone.textClass}`}>
                  RAM {state.vm_pct.toFixed(0)}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#e9ece7] dark:bg-[#0b0e0d] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 mc-anim-bar ${ramTone.barClass}`}
                  style={{ width: `${Math.min(100, Math.max(3, state.vm_pct))}%` }}
                />
              </div>
            </div>
          </div>

          {/* All Panels Grid (1-tap access to Health, Server, Backups, etc.) */}
          <div>
            <div className="flex items-center justify-between mb-2 px-0.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#8ea198]">
                Panels
              </span>
              <div className="flex items-center gap-3">
                {onOpenNotifications && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenNotifications();
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-300"
                  >
                    <Bell className="h-3.5 w-3.5" />
                    <span>Alerts{unreadAlertCount > 0 ? ` (${unreadAlertCount})` : ''}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenChat();
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 dark:text-sky-400"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Open Chat</span>
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {visibleTabs.map((tab, idx) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    style={{ '--stagger-i': idx } as React.CSSProperties}
                    onClick={() => {
                      onSelectTab(tab.id);
                      onClose();
                    }}
                    className={`mc-stagger-fast min-h-[54px] flex items-center gap-2.5 rounded-2xl border px-3 py-2 text-left active:scale-95 transition-all ${
                      active
                        ? 'border-teal-600/50 dark:border-teal-400/50 bg-teal-50 dark:bg-teal-500/15 text-teal-900 dark:text-teal-200 shadow-xs'
                        : 'border-[#e2e5df] dark:border-[#222d29] bg-white dark:bg-[#131b19] text-[#141816] dark:text-[#eef2f0]'
                    }`}
                  >
                    <span
                      className={`h-9 w-9 shrink-0 rounded-xl flex items-center justify-center ${
                        active
                          ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-[#081512]'
                          : 'bg-[#f1f3f0] dark:bg-[#1b2623] text-teal-700 dark:text-teal-400'
                      }`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold leading-tight truncate">
                        {tab.shortLabel}
                      </div>
                      <div className="text-[10.5px] font-mono text-[#525c57] dark:text-[#8ea198] leading-tight truncate mt-0.5">
                        {getTabMeta(tab.id)}
                      </div>
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  onSelectTab('home');
                  onClose();
                }}
                className={`${visibleTabs.length % 2 === 0 ? 'col-span-2' : ''} min-h-[50px] flex items-center gap-2.5 rounded-2xl border px-3 py-2 text-left active:scale-95 transition-all ${
                  activeTab === 'home'
                    ? 'border-teal-600/50 dark:border-teal-400/50 bg-teal-50 dark:bg-teal-500/15 text-teal-900 dark:text-teal-200'
                    : 'border-[#e2e5df] dark:border-[#222d29] bg-white dark:bg-[#131b19] text-[#141816] dark:text-[#eef2f0]'
                }`}
              >
                <span className="h-9 w-9 shrink-0 rounded-xl bg-[#f1f3f0] dark:bg-[#1b2623] text-[#525c57] dark:text-[#94a39c] flex items-center justify-center">
                  <Home className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold leading-tight truncate">Overview</div>
                  <div className="text-[10.5px] font-mono text-[#525c57] dark:text-[#8ea198] leading-tight truncate mt-0.5">
                    Server home &amp; connection addresses
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Power Controls (Admin) */}
          {!isViewer && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#8ea198] px-0.5">
                Server Power
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => {
                    onClose();
                    void onAction('start');
                  }}
                  className={`min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl text-xs font-bold active:scale-95 transition-all disabled:opacity-45 ${
                    javaOnline
                      ? 'border border-[#d6dad2] dark:border-[#283631] bg-white dark:bg-[#151e1b] text-[#7a847e] dark:text-[#8ea198]'
                      : 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-[#052e16] shadow-sm'
                  }`}
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Start Server</span>
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => {
                    onClose();
                    void onAction('restart');
                  }}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl border border-sky-500/35 bg-sky-50 dark:bg-sky-500/15 text-sky-800 dark:text-sky-300 text-xs font-bold active:scale-95 transition-all disabled:opacity-45"
                >
                  <RotateCw className={`h-4 w-4 ${busyAction === 'restart' ? 'animate-spin' : ''}`} />
                  <span>Restart</span>
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => setPendingConfirm('stop')}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl border border-amber-500/35 bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 text-xs font-bold active:scale-95 transition-all disabled:opacity-45"
                >
                  <Power className="h-4 w-4" />
                  <span>Stop</span>
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => {
                    onClose();
                    void onAction('backup');
                  }}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl border border-teal-500/35 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300 text-xs font-bold active:scale-95 transition-all disabled:opacity-45"
                >
                  <Save className="h-4 w-4" />
                  <span>Save Backup</span>
                </button>
              </div>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => setPendingConfirm('stop_sync')}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-50 dark:bg-rose-500/15 text-rose-800 dark:text-rose-300 text-xs font-bold active:scale-[0.98] transition-all disabled:opacity-45"
              >
                {busyAction === 'stop_sync' ? (
                  <HardDriveDownload className="h-4 w-4 animate-pulse" />
                ) : (
                  <PowerOff className="h-4 w-4" />
                )}
                <span>Stop &amp; Sync World to Drive</span>
              </button>
            </div>
          )}

          {/* Quick Commands Carousel */}
          {!isViewer && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#8ea198] px-0.5">
                Quick Commands
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {QUICK_CMDS.map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => {
                      onClose();
                      void onAction('cmd', cmd);
                    }}
                    className="shrink-0 min-h-[36px] rounded-xl border border-[#d6dad2] dark:border-[#273632] bg-white dark:bg-[#131b19] px-3 py-1.5 text-xs font-mono font-semibold text-[#141816] dark:text-[#dce5e0] active:scale-95 transition-transform whitespace-nowrap"
                  >
                    /{cmd}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Server Addresses (One-Tap Copy) */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#8ea198] px-0.5">
              Server Addresses
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#131b19] border border-[#e2e5df] dark:border-[#222d29] divide-y divide-[#e2e5df] dark:divide-[#222d29] overflow-hidden">
              {[
                { key: 'java' as const, label: 'Java', addr: SERVER_ADDRESSES.javaHost },
                { key: 'bedrock' as const, label: 'Bedrock', addr: SERVER_ADDRESSES.bedrockAddress },
                { key: 'fallback' as const, label: 'Direct IP', addr: SERVER_ADDRESSES.bedrockFallbackAddress },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => void handleCopyIp(item.addr, item.key)}
                  className="w-full min-h-[44px] px-3.5 py-2 flex items-center justify-between gap-2 text-left active:bg-[#f1f3f0] dark:active:bg-[#1a2421]"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#7a847e] dark:text-[#7f9189] mr-2">
                      {item.label}
                    </span>
                    <span className="text-xs font-mono font-semibold text-[#141816] dark:text-[#eef2f0] truncate">
                      {item.addr}
                    </span>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                    {copiedIp === item.key ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* System Tools Row */}
          <div className="space-y-2">
            <PWAInstallButton compact />
            <div className="grid grid-cols-2 gap-2">
              {onOpenPalette && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPalette();
                  }}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#e2e5df] dark:border-[#24322e] bg-white dark:bg-[#131b19] text-xs font-semibold text-[#141816] dark:text-[#eef2f0]"
                >
                  <Search className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                  <span>Search / Commands</span>
                </button>
              )}
              <button
                type="button"
                onClick={onToggleTheme}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#e2e5df] dark:border-[#24322e] bg-white dark:bg-[#131b19] text-xs font-semibold text-[#141816] dark:text-[#eef2f0]"
              >
                {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
              </button>
              {!isViewer && onRelink && (
                <button
                  type="button"
                  disabled={!hasGist || relinking}
                  onClick={() => {
                    onClose();
                    onRelink();
                  }}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#e2e5df] dark:border-[#24322e] bg-white dark:bg-[#131b19] text-xs font-semibold text-[#141816] dark:text-[#eef2f0] disabled:opacity-45"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${relinking ? 'animate-spin' : ''}`} />
                  <span>Re-link Gist</span>
                </button>
              )}
              {!isViewer && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenBridge();
                  }}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#e2e5df] dark:border-[#24322e] bg-white dark:bg-[#131b19] text-xs font-semibold text-teal-700 dark:text-teal-400"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Bridge Settings</span>
                </button>
              )}
            </div>
            {onLockConsole && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLockConsole();
                }}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 text-xs font-bold text-amber-800 dark:text-amber-300"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>{mode === 'demo' ? 'Exit UI Sandbox' : 'Lock Console'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={pendingConfirm !== null}
        title={pendingConfirm === 'stop_sync' ? 'Stop Server & Sync World?' : 'Power Off Server?'}
        description={
          pendingConfirm === 'stop_sync'
            ? 'Cleanly stops Minecraft, flushes chunks, and syncs your world backup to Google Drive.'
            : 'Cleanly shuts down the running Minecraft server.'
        }
        confirmLabel={pendingConfirm === 'stop_sync' ? 'Stop & Sync' : 'Stop Server'}
        tone={pendingConfirm === 'stop_sync' ? 'danger' : 'warning'}
        busy={busyAction !== null}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => {
          const act = pendingConfirm;
          setPendingConfirm(null);
          if (act) {
            onClose();
            void onAction(act);
          }
        }}
      />
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(sheetNode, document.body) : sheetNode;
};

import React, { useEffect, useRef, useState } from 'react';
import { SERVER_ADDRESSES } from '../utils/serverAddresses';
import {
  Check,
  Copy,
  Eye,
  HardDriveDownload,
  Link2,
  Lock,
  Menu,
  Moon,
  Play,
  Power,
  PowerOff,
  RefreshCw,
  RotateCw,
  Save,
  Search,
  Square,
  Sun,
  X,
} from 'lucide-react';
import type { ActionName, ConnectionMode, ServerState, TabId } from '../types/server';
import type { ThemeMode } from '../hooks/useTheme';
import { formatMetric, getRamBarTone, getTpsColorClass, isBedrockPlayer } from '../utils/consoleFormat';
import { formatIstDateTime } from '../utils/istTime';
import { getVisibleNavItems } from '../utils/navConfig';
import {
  detectSwipeAxisLock,
  evaluateDrawerGesture,
  type SwipeAxisLock,
} from '../utils/swipeGestures';
import { ConfirmModal } from './ConfirmModal';
import { HoldToConfirmButton, MagneticButton } from './MotionPrimitives';
import { PWAInstallButton } from './PWAInstallButton';

interface TopActionBarProps {
  state: ServerState;
  mode: ConnectionMode;
  theme: ThemeMode;
  onToggleTheme: () => void;
  busyAction: ActionName | null;
  onAction: (action: ActionName) => void;
  activeTab?: TabId;
  onSelectTab?: (tab: TabId) => void;
  hasGist?: boolean;
  relinking?: boolean;
  onRelink?: () => void;
  onOpenBridge: () => void;
  onLockConsole?: () => void;
  onOpenPalette?: (originRect?: DOMRect | null) => void;
  drawerOpen?: boolean;
  onDrawerOpenChange?: (open: boolean) => void;
  edgeDragPx?: number | null;
  profileMenu?: React.ReactNode;
}

export const TopActionBar: React.FC<TopActionBarProps> = ({
  state,
  mode,
  theme,
  onToggleTheme,
  busyAction,
  onAction,
  activeTab = 'console',
  onSelectTab,
  hasGist = false,
  relinking = false,
  onRelink,
  onOpenBridge,
  onLockConsole,
  onOpenPalette,
  drawerOpen,
  onDrawerOpenChange,
  edgeDragPx = null,
  profileMenu,
}) => {
  const [internalMenuOpen, setInternalMenuOpen] = useState(false);
  const mobileMenuOpen = drawerOpen !== undefined ? drawerOpen : internalMenuOpen;
  const setMobileMenuOpen = (next: boolean) => {
    onDrawerOpenChange?.(next);
    if (drawerOpen === undefined) {
      setInternalMenuOpen(next);
    }
  };
  const [pendingConfirm, setPendingConfirm] = useState<'stop' | 'stop_sync' | null>(null);
  const [copiedPort, setCopiedPort] = useState<'java' | 'bedrock' | null>(null);
  const drawerPanelRef = useRef<HTMLDivElement | null>(null);
  const drawerSwipeRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    velX: number;
    lock: SwipeAxisLock;
  } | null>(null);
  const [closeDrag, setCloseDrag] = useState<{ translateX: number; backdropOpacity: number } | null>(
    null,
  );

  const drawerWidth = drawerPanelRef.current?.offsetWidth || 310;
  const isEdgeOpening = edgeDragPx !== null && edgeDragPx > 0 && !mobileMenuOpen;
  const isDrawerVisible = mobileMenuOpen || isEdgeOpening;
  const isActivelyDragging = closeDrag !== null || isEdgeOpening;

  const drawerTranslateStyle = closeDrag
    ? `translate3d(${closeDrag.translateX}px, 0, 0)`
    : isEdgeOpening
      ? `translate3d(${Math.round(Math.min(0, -drawerWidth + edgeDragPx))}px, 0, 0)`
      : mobileMenuOpen
        ? 'translate3d(0, 0, 0)'
        : 'translate3d(-105%, 0, 0)';

  const drawerBackdropOpacity = closeDrag
    ? closeDrag.backdropOpacity
    : isEdgeOpening
      ? Math.max(0, Math.min(1, edgeDragPx / drawerWidth))
      : mobileMenuOpen
        ? 1
        : 0;

  useEffect(() => {
    if (!mobileMenuOpen) {
      setCloseDrag(null);
      drawerSwipeRef.current = null;
    }
  }, [mobileMenuOpen]);

  const javaOnline = state.status === 'ONLINE';
  const javaBooting = state.status === 'BOOTING';
  const bedrockOnline = state.bedrock_state === 'NetherNet Online';
  const playitOnline = state.playit_state === 'Connected';
  const watchdogActive = state.auto_backup || state.status === 'ONLINE';
  const isViewer = state.role === 'viewer';
  const visibleTabs = getVisibleNavItems(state.role);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const statusDot =
    javaOnline
      ? 'bg-emerald-500 dark:bg-emerald-400'
      : javaBooting
        ? 'bg-amber-500 dark:bg-amber-400'
        : 'bg-rose-500 dark:bg-rose-400';

  const statusText =
    javaOnline
      ? 'text-emerald-700 dark:text-emerald-400'
      : javaBooting
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-rose-700 dark:text-rose-400';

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

  const handleCopyText = async (text: string, which: 'java' | 'bedrock') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPort(which);
      setTimeout(() => setCopiedPort(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <>
      {/* Permanent Sticky Top Header (Phone compact symbol menu + Desktop toolbar) */}
      <header className="sticky top-0 z-30 shrink-0 bg-white/95 dark:bg-[#111614]/95 backdrop-blur-md border-b border-[#e2e5df] dark:border-[#232c28]">
        {/* Mobile Permanent Header (<841px): Menu + Status + Compact Power Symbols */}
        <div className="flex min-[841px]:hidden flex-col">
          <div className="px-2.5 h-[50px] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open server menu"
                title="Open server menu"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#141816] dark:text-[#eef2f0] active:scale-95 transition-transform"
              >
                <Menu className="h-4.5 w-4.5" />
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="flex items-center gap-1.5 min-w-0 text-left"
                title="Tap for server info & bridge tools"
              >
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  {state.status !== 'OFFLINE' && (
                    <span
                      className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-70 ${statusDot}`}
                    />
                  )}
                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${statusDot}`} />
                </span>
                <div className="min-w-0 leading-tight">
                  <div className="flex items-center gap-1">
                    <span className={`text-[11px] font-extrabold tracking-wide ${statusText}`}>
                      {state.status}
                    </span>
                    <span className="text-[11px] font-mono font-semibold text-[#141816] dark:text-[#eef2f0]">
                      {state.online}/{state.max}
                    </span>
                  </div>
                  <div className="text-[10px] font-mono tabular-nums text-[#525c57] dark:text-[#94a39c] whitespace-nowrap">
                    {formatMetric(state.tps, 1)} TPS · {state.vm_pct.toFixed(0)}%
                  </div>
                </div>
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isViewer ? (
                <div className="inline-flex items-center gap-1 rounded-xl border border-sky-700/25 dark:border-sky-400/35 bg-sky-50 dark:bg-sky-500/15 px-2 py-1.5 text-[11px] font-bold text-sky-800 dark:text-sky-300 shrink-0">
                  <Eye className="h-3.5 w-3.5" />
                  <span>View</span>
                </div>
              ) : (
                <div className="flex items-center gap-1 shrink-0" role="group" aria-label="Quick server controls">
                  {/* Start: Vibrant when offline, subdued when already online */}
                  <button
                    type="button"
                    onClick={() => onAction('start')}
                    disabled={busyAction !== null}
                    aria-label="Start server"
                    title={javaOnline ? 'Server is already online' : 'Start Server'}
                    className={`flex h-9 w-9 items-center justify-center rounded-xl active:scale-95 transition-all disabled:opacity-45 ${
                      javaOnline
                        ? 'border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#7a847e] dark:text-[#7f8f88]'
                        : 'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#052e16] shadow-xs'
                    }`}
                  >
                    <Play className="h-4 w-4 fill-current translate-x-[0.5px]" />
                  </button>

                  {/* Restart: Sky Arrow */}
                  <button
                    type="button"
                    onClick={() => onAction('restart')}
                    disabled={busyAction !== null}
                    aria-label="Restart server"
                    title="Restart Server"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-500/35 bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 active:scale-95 transition-all disabled:opacity-45"
                  >
                    <RotateCw className={`h-4 w-4 ${busyAction === 'restart' ? 'animate-spin' : ''}`} />
                  </button>

                  {/* Stop: Classic O| Power Symbol */}
                  <button
                    type="button"
                    onClick={() => setPendingConfirm('stop')}
                    disabled={busyAction !== null}
                    aria-label="Stop server"
                    title="Stop Server (Power Off)"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 active:scale-95 transition-all disabled:opacity-45"
                  >
                    <Power className="h-4 w-4" />
                  </button>

                  {/* Save World */}
                  <button
                    type="button"
                    onClick={() => onAction('backup')}
                    disabled={busyAction !== null}
                    aria-label="Save and backup world"
                    title="Save & Backup World"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-500/40 bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 active:scale-95 transition-all disabled:opacity-45"
                  >
                    <Save className="h-4 w-4" />
                  </button>

                  {/* Stop & Sync to Drive */}
                  <button
                    type="button"
                    onClick={() => setPendingConfirm('stop_sync')}
                    disabled={busyAction !== null}
                    aria-label="Stop server and sync world"
                    title="Stop & Sync World to Drive"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 active:scale-95 transition-all disabled:opacity-45"
                  >
                    {busyAction === 'stop_sync' ? (
                      <HardDriveDownload className="h-4 w-4 animate-pulse" />
                    ) : (
                      <PowerOff className="h-4 w-4" />
                    )}
                  </button>
                </div>
              )}
              {profileMenu}
            </div>
          </div>

          {/* Slim Sticky Service Strip (Java / Bedrock / Playit at 1 glance) */}
          <div className="px-3 h-6 border-t border-[#e2e5df]/70 dark:border-[#232c28]/80 bg-[#f9faf8] dark:bg-[#0d1110] flex items-center justify-between gap-2 text-[10px] font-mono text-[#525c57] dark:text-[#94a39c] overflow-x-auto">
            <div className="flex items-center gap-3 whitespace-nowrap">
              <span className="inline-flex items-center gap-1">
                <span className={`h-1.5 w-1.5 rounded-full ${javaOnline ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                J:{state.port}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className={`h-1.5 w-1.5 rounded-full ${bedrockOnline ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                PE:{bedrockOnline ? 'OK' : state.bedrock_state}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className={`h-1.5 w-1.5 rounded-full ${playitOnline ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                Playit:{playitOnline ? `${state.tunnels}T` : state.playit_state}
              </span>
            </div>
            <span className="shrink-0">
              {mode === 'demo'
                ? 'DEMO'
                : `Sync ${formatIstDateTime(state.last_sync, { includeSeconds: false })}`}
            </span>
          </div>
        </div>

        {/* Desktop Service Telemetry + Action Buttons (>=841px) */}
        <div className="hidden min-[841px]:flex flex-wrap items-center justify-between gap-4 px-5 py-3 w-full">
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

          <div className="flex items-center gap-2 shrink-0">
            {onOpenPalette && (
              <MagneticButton
                type="button"
                strength={3.5}
                onClick={(e) => onOpenPalette(e.currentTarget.getBoundingClientRect())}
                title="Open Quick Command Palette (Ctrl+K / ⌘K)"
                aria-label="Open command palette"
                className="min-h-[36px] inline-flex items-center gap-2 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#161e1b] px-3 py-1.5 text-xs font-medium text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white hover:border-[#b9c1b6] dark:hover:border-[#394842] transition-colors whitespace-nowrap"
              >
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden lg:inline">Commands</span>
                <kbd className="rounded border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#0f1412] px-1.5 py-0.5 text-[10px] font-mono text-[#7a847e] dark:text-[#8ea198]">
                  ⌘K
                </kbd>
              </MagneticButton>
            )}

            {isViewer ? (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-sky-700/25 dark:border-sky-400/35 bg-sky-50 dark:bg-sky-500/15 px-3.5 py-1.5 text-xs font-bold text-sky-800 dark:text-sky-300">
                <Eye className="h-3.5 w-3.5" />
                <span>Read-Only Friend Mode</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                <MagneticButton
                  type="button"
                  strength={3.5}
                  onClick={() => onAction('start')}
                  disabled={busyAction !== null}
                  title={javaOnline ? 'Server is already online' : 'Start Server'}
                  className={`mc-btn-sheen min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap disabled:opacity-50 ${
                    javaOnline
                      ? 'border border-[#d6dad2] dark:border-[#2a3530] bg-transparent text-[#525c57] dark:text-[#8ea198] hover:bg-[#f4f5f2] dark:hover:bg-[#1a221f]'
                      : 'bg-emerald-700 dark:bg-emerald-500 text-white dark:text-[#0b0e0d] hover:bg-emerald-800 dark:hover:bg-emerald-400 font-bold'
                  }`}
                >
                  <Play className="h-3.5 w-3.5 fill-current shrink-0" />
                  <span>Start</span>
                </MagneticButton>

                <MagneticButton
                  type="button"
                  strength={3}
                  onClick={() => onAction('restart')}
                  disabled={busyAction !== null}
                  className="mc-btn-sheen min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-sky-700/25 dark:border-sky-400/30 bg-sky-50 dark:bg-sky-500/12 px-3 py-1.5 text-xs font-semibold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-500/20 whitespace-nowrap disabled:opacity-50"
                >
                  <RotateCw className={`h-3.5 w-3.5 shrink-0 ${busyAction === 'restart' ? 'animate-spin' : ''}`} />
                  <span>Restart</span>
                </MagneticButton>

                <button
                  type="button"
                  onClick={() => onAction('stop')}
                  disabled={busyAction !== null}
                  className="mc-btn-sheen min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-amber-700/25 dark:border-amber-400/30 bg-amber-50 dark:bg-amber-500/12 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/20 whitespace-nowrap disabled:opacity-50"
                >
                  <Square className="h-3.5 w-3.5 shrink-0" />
                  <span>Stop</span>
                </button>

                <MagneticButton
                  type="button"
                  strength={3}
                  onClick={() => onAction('backup')}
                  disabled={busyAction !== null}
                  className="mc-btn-sheen min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-teal-700/25 dark:border-teal-400/30 bg-teal-50 dark:bg-teal-500/12 px-3 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/20 whitespace-nowrap disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5 shrink-0" />
                  <span>Save</span>
                </MagneticButton>

                <HoldToConfirmButton
                  onConfirm={() => onAction('stop_sync')}
                  holdMs={950}
                  disabled={busyAction !== null}
                  label="Stop & Sync"
                  holdingLabel="Hold to Stop…"
                  tone="danger"
                  title="Hold to cleanly stop server & sync backup to Drive"
                  icon={
                    busyAction === 'stop_sync' ? (
                      <HardDriveDownload className="h-3.5 w-3.5 shrink-0 animate-pulse" />
                    ) : (
                      <PowerOff className="h-3.5 w-3.5 shrink-0" />
                    )
                  }
                  className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-rose-700/25 dark:border-rose-400/30 bg-rose-50 dark:bg-rose-500/12 px-3 py-1.5 text-xs font-semibold text-rose-800 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-all whitespace-nowrap disabled:opacity-50"
                />
              </div>
            )}
            {profileMenu}
          </div>
        </div>
      </header>

      {/* Animated Slide-out Phone Drawer Menu (<841px) with Live Swipe Close */}
      <div
        role="dialog"
        aria-modal="true"
        aria-hidden={!isDrawerVisible}
        aria-label="Mobile server control drawer"
        data-swipe-ignore="true"
        style={{ backgroundColor: `rgba(0, 0, 0, ${(0.58 * drawerBackdropOpacity).toFixed(3)})` }}
        className={`fixed inset-0 z-50 min-[841px]:hidden flex backdrop-blur-[2px] ${
          isActivelyDragging ? '' : 'transition-all duration-300 mc-spring-transition'
        } ${isDrawerVisible ? 'pointer-events-auto visible opacity-100' : 'pointer-events-none invisible opacity-0'}`}
        onClick={() => setMobileMenuOpen(false)}
      >
        <div
          ref={drawerPanelRef}
          style={{ transform: drawerTranslateStyle }}
          className={`relative w-[min(86vw,340px)] h-[100dvh] bg-white dark:bg-[#111614] border-r border-[#e2e5df] dark:border-[#232c28] px-3 py-2.5 flex flex-col justify-between gap-2 overflow-hidden shadow-2xl touch-pan-y will-change-transform ${
            isActivelyDragging ? 'transition-none' : 'transition-transform duration-300 mc-spring-transition'
          }`}
          onClick={(e) => e.stopPropagation()}
          onTouchStart={(e) => {
            if (!mobileMenuOpen || e.touches.length !== 1) return;
            const t = e.touches[0];
            drawerSwipeRef.current = {
              startX: t.clientX,
              startY: t.clientY,
              lastX: t.clientX,
              lastTime: performance.now(),
              velX: 0,
              lock: 'pending',
            };
          }}
          onTouchMove={(e) => {
            const st = drawerSwipeRef.current;
            if (!st || e.touches.length !== 1) return;
            const t = e.touches[0];
            const dx = t.clientX - st.startX;
            const dy = t.clientY - st.startY;
            if (st.lock === 'pending') {
              const lock = detectSwipeAxisLock(dx, dy, 10);
              if (lock === 'pending') return;
              st.lock = lock;
            }
            if (st.lock !== 'horizontal') return;
            const now = performance.now();
            const dt = Math.max(8, now - st.lastTime);
            st.velX = (t.clientX - st.lastX) / dt;
            st.lastX = t.clientX;
            st.lastTime = now;
            if (dx < 0) {
              const res = evaluateDrawerGesture({
                mode: 'closing',
                deltaX: dx,
                velocityX: st.velX,
                drawerWidth,
              });
              setCloseDrag({ translateX: res.translateX, backdropOpacity: res.backdropOpacity });
            }
          }}
          onTouchEnd={() => {
            const st = drawerSwipeRef.current;
            drawerSwipeRef.current = null;
            if (!st || st.lock !== 'horizontal') {
              setCloseDrag(null);
              return;
            }
            const res = evaluateDrawerGesture({
              mode: 'closing',
              deltaX: st.lastX - st.startX,
              velocityX: st.velX,
              drawerWidth,
            });
            setCloseDrag(null);
            if (res.commit) {
              setMobileMenuOpen(false);
            }
          }}
          onTouchCancel={() => {
            drawerSwipeRef.current = null;
            setCloseDrag(null);
          }}
        >
          {/* Subtle Right-Edge Swipe Handle Indicator */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 h-10 w-1 rounded-full bg-[#d6dad2] dark:bg-[#2a3530] opacity-70"
          />
            {/* Top: Compact Header + Unified Telemetry + Server Controls */}
            <div className="flex flex-col gap-2.5 min-h-0">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#e2e5df] dark:border-[#232c28]">
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab?.('home');
                    setMobileMenuOpen(false);
                  }}
                  aria-label="Go to Server Overview page"
                  className="flex items-center gap-2.5 min-w-0 text-left"
                >
                  <img
                    src="./pwa-192x192.png"
                    onError={(e) => {
                      e.currentTarget.src = './icon.svg';
                    }}
                    alt="MC 26.3 Server"
                    className="h-9 w-9 shrink-0 rounded-xl object-cover border border-black/10 dark:border-white/10"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#141816] dark:text-[#eef2f0] truncate">
                      MC 26.3 SMP
                    </div>
                    <div className="text-[11px] text-[#525c57] dark:text-[#94a39c] truncate">
                      {mode === 'demo' ? 'Crossplay World' : 'Fabric · Crossplay'}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close mobile menu"
                  className="h-8 w-8 shrink-0 flex items-center justify-center rounded-xl border border-[#e2e5df] dark:border-[#232c28] text-[#525c57] dark:text-[#94a39c]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Unified Telemetry, RAM, TPS, Ports & Online Players Card */}
              <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#151b19] p-2.5 space-y-2">
                <div className="grid grid-cols-2 gap-1.5">
                  {serviceBadge('Java', javaOnline ? String(state.port) : state.status, javaOnline, javaBooting)}
                  {serviceBadge('Bedrock', bedrockOnline ? 'NetherNet' : state.bedrock_state, bedrockOnline)}
                  {serviceBadge('Playit', playitOnline ? `${state.tunnels} tun` : state.playit_state, playitOnline)}
                  {serviceBadge('Watchdog', watchdogActive ? 'Active' : 'Idle', watchdogActive, !watchdogActive)}
                </div>

                <div className="space-y-1 pt-1 border-t border-[#e2e5df] dark:border-[#232c28]">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="font-bold text-[#141816] dark:text-[#eef2f0]">
                      TPS <span className={getTpsColorClass(state.tps)}>{formatMetric(state.tps, 1)}</span>
                    </span>
                    <span className={getRamBarTone(state.vm_pct).textClass}>
                      RAM {state.vm_pct.toFixed(0)}% ({state.vm_used.toFixed(1)}/{state.vm_total.toFixed(1)}G)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#e2e5df] dark:bg-[#0b0e0d] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 mc-anim-bar ${getRamBarTone(state.vm_pct).barClass}`}
                      style={{ width: `${Math.min(100, Math.max(3, state.vm_pct))}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono">
                  <div className="flex items-center gap-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleCopyText(SERVER_ADDRESSES.javaHost, 'java')}
                      title={`Copy Java address: ${SERVER_ADDRESSES.javaHost}`}
                      className="inline-flex items-center gap-1 rounded-md bg-white dark:bg-[#1b2320] border border-[#d6dad2] dark:border-[#2a3530] px-1.5 py-0.5 text-[#141816] dark:text-[#eef2f0]"
                    >
                      {copiedPort === 'java' ? <Check className="h-2.5 w-2.5 text-emerald-500" /> : <Copy className="h-2.5 w-2.5" />}
                      <span>Java IP</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyText(SERVER_ADDRESSES.bedrockAddress, 'bedrock')}
                      title={`Copy Bedrock address: ${SERVER_ADDRESSES.bedrockAddress}`}
                      className="inline-flex items-center gap-1 rounded-md bg-white dark:bg-[#1b2320] border border-[#d6dad2] dark:border-[#2a3530] px-1.5 py-0.5 text-[#141816] dark:text-[#eef2f0]"
                    >
                      {copiedPort === 'bedrock' ? <Check className="h-2.5 w-2.5 text-emerald-500" /> : <Copy className="h-2.5 w-2.5" />}
                      <span>PE IP</span>
                    </button>
                  </div>
                  <span className="text-[#525c57] dark:text-[#94a39c] truncate">
                    {state.world_mb.toFixed(0)}MB · {state.uptime}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
                    Online ({state.online}):
                  </span>
                  {state.players.length > 0 ? (
                    <>
                      {state.players.slice(0, 4).map((p) => {
                        const br = isBedrockPlayer(p);
                        return (
                          <span
                            key={p}
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-mono font-semibold border ${
                              br
                                ? 'border-teal-500/30 bg-teal-500/15 text-teal-700 dark:text-teal-300'
                                : 'border-sky-500/30 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                            }`}
                          >
                            {p}
                          </span>
                        );
                      })}
                      {state.players.length > 4 && (
                        <span className="text-[10px] font-mono text-[#7a847e]">
                          +{state.players.length - 4}
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="text-[10px] text-[#7a847e]">Empty</span>
                  )}
                </div>
              </div>

              {/* Compact 2-Row Power Controls */}
              {!isViewer && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
                    Server Controls
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onAction('start');
                      }}
                      disabled={busyAction !== null}
                      title={javaOnline ? 'Server is already online' : 'Start Server'}
                      className={`h-9 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs active:scale-95 transition-all duration-150 mc-spring-transition disabled:opacity-45 ${
                        javaOnline
                          ? 'border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1a221f] text-[#7a847e] dark:text-[#8ea198] font-semibold'
                          : 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-[#052e16] font-bold'
                      }`}
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Start</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onAction('restart');
                      }}
                      disabled={busyAction !== null}
                      className="h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 text-xs font-bold active:scale-95 transition-all duration-150 mc-spring-transition disabled:opacity-45"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      <span>Restart</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onAction('stop');
                      }}
                      disabled={busyAction !== null}
                      className="h-9 inline-flex items-center justify-center gap-1 rounded-xl border border-amber-500/35 bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[11px] font-bold active:scale-95 transition-all duration-150 mc-spring-transition disabled:opacity-45"
                    >
                      <Power className="h-3.5 w-3.5" />
                      <span>Stop</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onAction('backup');
                      }}
                      disabled={busyAction !== null}
                      className="h-9 inline-flex items-center justify-center gap-1 rounded-xl border border-teal-500/35 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300 text-[11px] font-bold active:scale-95 transition-all duration-150 mc-spring-transition disabled:opacity-45"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>Save</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onAction('stop_sync');
                      }}
                      disabled={busyAction !== null}
                      className="h-9 inline-flex items-center justify-center gap-1 rounded-xl border border-rose-500/35 bg-rose-50 dark:bg-rose-500/15 text-rose-800 dark:text-rose-300 text-[11px] font-bold active:scale-95 transition-all duration-150 mc-spring-transition disabled:opacity-45"
                    >
                      <PowerOff className="h-3.5 w-3.5" />
                      <span>Stop+Sync</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer: Clean 6-Button Grid + Bridge, Relink, Theme, PWA */}
            <div className="space-y-2.5 pt-2 border-t border-[#e2e5df] dark:border-[#232c28] shrink-0">
              {onSelectTab && (
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#7a847e] dark:text-[#6e7e77] mb-1.5">
                    Panels ({visibleTabs.length})
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {visibleTabs.map((tab) => {
                      const Icon = tab.icon;
                      const isCurrent = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            onSelectTab(tab.id);
                            setMobileMenuOpen(false);
                          }}
                          aria-current={isCurrent ? 'page' : undefined}
                          className={`relative min-h-[52px] flex items-center gap-2.5 rounded-2xl border px-3 py-2 text-left active:scale-95 transition-all duration-150 mc-spring-transition ${
                            isCurrent
                              ? 'border-teal-600/50 dark:border-teal-400/50 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300 shadow-xs'
                              : 'border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#151b19] text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white'
                          }`}
                        >
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                              isCurrent
                                ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-[#0b0e0d]'
                                : 'bg-white dark:bg-[#1b2320]'
                            }`}
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold leading-tight truncate">
                              {tab.shortLabel}
                            </div>
                            <div className="text-[10px] opacity-75 leading-tight truncate">
                              {tab.subtitle}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-[#e2e5df] dark:border-[#232c28] space-y-1.5">
                <PWAInstallButton compact />
                <div className={`grid gap-1.5 ${isViewer ? 'grid-cols-1' : 'grid-cols-3'}`}>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="h-9 flex items-center justify-center gap-1 rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#151b19] px-2 text-xs font-semibold text-[#141816] dark:text-[#eef2f0]"
                  >
                    {theme === 'light' ? (
                      <Moon key="moon-m" className="h-3.5 w-3.5 mc-icon-swap" />
                    ) : (
                      <Sun key="sun-m" className="h-3.5 w-3.5 mc-icon-swap" />
                    )}
                    <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
                  </button>
                  {!isViewer && onRelink && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onRelink();
                      }}
                      disabled={!hasGist || relinking}
                      className="h-9 flex items-center justify-center gap-1 rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#151b19] px-2 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] disabled:opacity-45"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${relinking ? 'animate-spin' : ''}`} />
                      <span>Re-link</span>
                    </button>
                  )}
                  {!isViewer && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onOpenBridge();
                      }}
                      className="h-9 flex items-center justify-center gap-1 rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#151b19] px-2 text-xs font-semibold text-teal-700 dark:text-teal-400"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      <span>Bridge</span>
                    </button>
                  )}
                </div>
                {onLockConsole && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLockConsole();
                    }}
                    className="w-full h-9 flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 px-3 text-xs font-bold text-amber-800 dark:text-amber-300"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Lock Console</span>
                  </button>
                )}
              </div>
            </div>
        </div>
      </div>

      {/* Safety Confirm Dialog for compact mobile Stop / Stop & Sync */}
      <ConfirmModal
        open={pendingConfirm !== null}
        title={pendingConfirm === 'stop_sync' ? 'Stop Server & Sync World?' : 'Power Off Server?'}
        description={
          pendingConfirm === 'stop_sync'
            ? 'This will cleanly stop Minecraft, save chunks, and sync your world backup to Google Drive.'
            : 'This will cleanly shut down the running Minecraft server.'
        }
        confirmLabel={pendingConfirm === 'stop_sync' ? 'Stop & Sync' : 'Stop Server'}
        tone={pendingConfirm === 'stop_sync' ? 'danger' : 'warning'}
        busy={busyAction !== null}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => {
          const act = pendingConfirm;
          setPendingConfirm(null);
          if (act) onAction(act);
        }}
      />
    </>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bell,
  BellOff,
  Check,
  CheckCheck,
  HardDrive,
  HeartPulse,
  MessageCircle,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { TabId, UsernameChangeRequest } from '../types/server';
import {
  canUseBrowserNotifications,
  playAlertTone,
  type AlertCategory,
  type AlertEvent,
  type AlertPreferences,
} from '../utils/alertEngine';

interface NotificationCenterModalProps {
  open: boolean;
  onClose: () => void;
  events: AlertEvent[];
  prefs: AlertPreferences;
  onUpdatePrefs: (next: AlertPreferences) => void;
  onMarkAllRead: () => void;
  onMarkRead: (id: string) => void;
  onClearAll: () => void;
  onNavigateTab: (tab: TabId) => void;
  /** Optional admin username change requests */
  nameRequests?: UsernameChangeRequest[];
  isAdmin?: boolean;
  onApproveRequest?: (id: string) => void;
  onRejectRequest?: (id: string) => void;
  defaultView?: 'all' | 'alerts' | 'requests' | 'settings';
}

type CenterView = 'all' | 'alerts' | 'requests' | 'settings';

const CATEGORY_META: Record<
  AlertCategory,
  { label: string; hint: string; icon: React.ComponentType<{ className?: string }>; tone: string }
> = {
  chat: {
    label: 'In-Game Chat',
    hint: 'Player messages sent in Minecraft',
    icon: MessageCircle,
    tone: 'text-sky-600 dark:text-sky-300',
  },
  presence: {
    label: 'Joins & Leaves',
    hint: 'Java & Bedrock connection activity',
    icon: Users,
    tone: 'text-emerald-600 dark:text-emerald-300',
  },
  health: {
    label: 'TPS / RAM Health',
    hint: 'Lag spikes, MSPT warnings & memory alerts',
    icon: HeartPulse,
    tone: 'text-amber-600 dark:text-amber-300',
  },
  backups: {
    label: 'Snapshots & Sync',
    hint: '5m fast & 1h hourly backup confirmations',
    icon: HardDrive,
    tone: 'text-teal-600 dark:text-teal-300',
  },
  errors: {
    label: 'Errors & Outages',
    hint: 'Server crashes, offline drops & log errors',
    icon: ShieldAlert,
    tone: 'text-rose-600 dark:text-rose-300',
  },
};

const SEVERITY_DOT: Record<AlertEvent['severity'], string> = {
  info: 'bg-sky-500',
  success: 'bg-emerald-500',
  warn: 'bg-amber-500',
  critical: 'bg-rose-500',
};

export const NotificationCenterModal: React.FC<NotificationCenterModalProps> = ({
  open,
  onClose,
  events,
  prefs,
  onUpdatePrefs,
  onMarkAllRead,
  onMarkRead,
  onClearAll,
  onNavigateTab,
  nameRequests = [],
  isAdmin = false,
  onApproveRequest,
  onRejectRequest,
  defaultView = 'all',
}) => {
  const [view, setView] = useState<CenterView>(defaultView);
  const [browserPerm, setBrowserPerm] = useState<NotificationPermission | 'unsupported'>(() => {
    if (!canUseBrowserNotifications()) return 'unsupported';
    return Notification.permission;
  });

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    setView(defaultView);
    if (canUseBrowserNotifications()) {
      setBrowserPerm(Notification.permission);
    }
  }, [open, defaultView]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!open) return null;

  const pendingRequests = nameRequests.filter((r) => r.status === 'pending');
  const unreadAlerts = events.filter((e) => !e.read).length;

  const handleToggleBrowserAlerts = async () => {
    if (!canUseBrowserNotifications()) return;
    if (!prefs.browserAlertsEnabled) {
      let perm: NotificationPermission = Notification.permission;
      if (perm === 'default') {
        try {
          perm = await Notification.requestPermission();
        } catch {
          perm = 'denied';
        }
      }
      setBrowserPerm(perm);
      onUpdatePrefs({ ...prefs, browserAlertsEnabled: perm === 'granted' });
      return;
    }
    onUpdatePrefs({ ...prefs, browserAlertsEnabled: false });
  };

  const tabs: { id: CenterView; label: string; count?: number }[] = isAdmin
    ? [
        { id: 'all', label: 'All', count: unreadAlerts + pendingRequests.length },
        { id: 'alerts', label: 'Alerts', count: unreadAlerts },
        { id: 'requests', label: 'Requests', count: pendingRequests.length },
        { id: 'settings', label: 'Settings' },
      ]
    : [
        { id: 'all', label: 'All', count: unreadAlerts },
        { id: 'alerts', label: 'Alerts', count: unreadAlerts },
        { id: 'settings', label: 'Settings' },
      ];

  const showAlerts = view === 'all' || view === 'alerts';
  const showRequests = isAdmin && (view === 'all' || view === 'requests');

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Notification center"
      data-swipe-ignore="true"
      onClick={onClose}
      className="fixed inset-0 z-[95] flex items-end sm:items-start sm:justify-end sm:p-4 sm:pt-16 bg-black/50 backdrop-blur-[2px] mc-anim-backdrop"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[420px] max-h-[86dvh] sm:max-h-[min(680px,calc(100dvh-5rem))] rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#111917] border-t sm:border border-[#dfe3dc] dark:border-[#24322e] shadow-2xl flex flex-col overflow-hidden mc-sheet-spring-in sm:mc-anim-pop"
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-2 flex justify-center">
          <div className="h-1 w-10 rounded-full bg-[#cfd4cc] dark:bg-[#2e3e39]" />
        </div>

        {/* Header */}
        <div className="shrink-0 px-4 py-3 border-b border-[#e2e5df] dark:border-[#1f2c28] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-8 w-8 shrink-0 rounded-xl bg-teal-700/10 dark:bg-teal-400/15 text-teal-700 dark:text-teal-300 flex items-center justify-center">
              <Bell className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-[#141816] dark:text-[#eef2f0] leading-tight">
                Notifications
              </h2>
              <p className="text-[11px] font-mono tabular-nums text-[#525c57] dark:text-[#8ea198]">
                {unreadAlerts + (isAdmin ? pendingRequests.length : 0)} unread · {events.length} logged
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {view !== 'settings' && events.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  title="Mark all alerts as read"
                  aria-label="Mark all read"
                  className="h-8 w-8 flex items-center justify-center rounded-lg border border-[#e2e5df] dark:border-[#24322e] bg-[#f4f5f2] dark:bg-[#17221f] text-[#525c57] dark:text-[#94a39c] hover:text-teal-700 dark:hover:text-teal-300 transition-colors"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onClearAll}
                  title="Clear alert history"
                  aria-label="Clear all alerts"
                  className="h-8 w-8 flex items-center justify-center rounded-lg border border-[#e2e5df] dark:border-[#24322e] bg-[#f4f5f2] dark:bg-[#17221f] text-[#525c57] dark:text-[#94a39c] hover:text-rose-600 dark:hover:text-rose-300 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="h-8 w-8 flex items-center justify-center rounded-lg border border-[#e2e5df] dark:border-[#24322e] bg-[#f4f5f2] dark:bg-[#17221f] text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Segmented Sub-tabs */}
        <div className="shrink-0 px-3 pt-2.5 pb-2 border-b border-[#e2e5df] dark:border-[#1f2c28]">
          <div
            className={`grid gap-1 rounded-xl bg-[#f1f3f0] dark:bg-[#0b1110] p-1 border border-[#e2e5df] dark:border-[#1f2c28] ${
              tabs.length === 4 ? 'grid-cols-4' : 'grid-cols-3'
            }`}
          >
            {tabs.map((tab) => {
              const active = view === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setView(tab.id)}
                  className={`min-h-[32px] rounded-lg px-2 py-1 text-[11.5px] font-bold flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-[#1b2623] text-[#141816] dark:text-white shadow-xs'
                      : 'text-[#525c57] dark:text-[#8ea198] hover:text-[#141816] dark:hover:text-white'
                  }`}
                >
                  {tab.id === 'settings' && <SlidersHorizontal className="h-3 w-3 shrink-0" />}
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && tab.count > 0 && (
                    <span className="font-mono text-[10px] font-bold text-teal-700 dark:text-teal-300 tabular-nums">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {view === 'settings' ? (
            <div className="space-y-4">
              {/* Delivery Controls */}
              <div className="space-y-2">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#7a847e] dark:text-[#7f9189] px-0.5">
                  Delivery &amp; Audio
                </div>

                {/* Browser Push Alerts */}
                <div className="flex items-center justify-between gap-3 py-2.5 px-3 rounded-xl border border-[#e2e5df] dark:border-[#222d29] bg-[#fafaf8] dark:bg-[#141d1a]">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#141816] dark:text-[#eef2f0]">
                      Browser Alerts (Background Tab)
                    </div>
                    <div className="text-[11px] text-[#525c57] dark:text-[#8ea198]">
                      {browserPerm === 'unsupported'
                        ? 'Not supported in this browser'
                        : browserPerm === 'denied'
                          ? 'Blocked in browser site settings'
                          : 'Notify only when this tab is in the background'}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs.browserAlertsEnabled}
                    disabled={browserPerm === 'unsupported' || browserPerm === 'denied'}
                    onClick={() => void handleToggleBrowserAlerts()}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-40 ${
                      prefs.browserAlertsEnabled ? 'bg-teal-600' : 'bg-[#cbd1c7] dark:bg-[#2a3833]'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        prefs.browserAlertsEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Sound Toggle + Volume Slider */}
                <div className="py-2.5 px-3 rounded-xl border border-[#e2e5df] dark:border-[#222d29] bg-[#fafaf8] dark:bg-[#141d1a] space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      {prefs.soundEnabled ? (
                        <Volume2 className="h-4 w-4 text-teal-700 dark:text-teal-400 shrink-0" />
                      ) : (
                        <VolumeX className="h-4 w-4 text-[#7a847e] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#141816] dark:text-[#eef2f0]">
                          Subtle Sound Cues
                        </div>
                        <div className="text-[11px] text-[#525c57] dark:text-[#8ea198]">
                          Soft Web Audio chimes for live alerts
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={prefs.soundEnabled}
                      onClick={() => onUpdatePrefs({ ...prefs, soundEnabled: !prefs.soundEnabled })}
                      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                        prefs.soundEnabled ? 'bg-teal-600' : 'bg-[#cbd1c7] dark:bg-[#2a3833]'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                          prefs.soundEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {prefs.soundEnabled && (
                    <div className="flex items-center gap-3 pt-1">
                      <input
                        type="range"
                        min={0.05}
                        max={1}
                        step={0.05}
                        value={prefs.volume}
                        aria-label="Alert sound volume"
                        onChange={(e) =>
                          onUpdatePrefs({ ...prefs, volume: Number(e.target.value) })
                        }
                        className="flex-1 accent-teal-600 cursor-pointer"
                      />
                      <span className="w-9 text-right text-[11px] font-mono tabular-nums text-[#525c57] dark:text-[#8ea198]">
                        {Math.round(prefs.volume * 100)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => playAlertTone('chat', 'info', prefs.volume)}
                        className="min-h-[30px] rounded-lg border border-teal-600/35 bg-teal-50 dark:bg-teal-500/15 px-2.5 text-[11px] font-bold text-teal-800 dark:text-teal-300"
                      >
                        Test
                      </button>
                    </div>
                  )}
                </div>

                {/* Haptic Feedback */}
                <div className="flex items-center justify-between gap-3 py-2.5 px-3 rounded-xl border border-[#e2e5df] dark:border-[#222d29] bg-[#fafaf8] dark:bg-[#141d1a]">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#141816] dark:text-[#eef2f0]">
                      Mobile Haptic Tap
                    </div>
                    <div className="text-[11px] text-[#525c57] dark:text-[#8ea198]">
                      Brief vibration pulse on supported phones
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs.hapticsEnabled}
                    onClick={() =>
                      onUpdatePrefs({ ...prefs, hapticsEnabled: !prefs.hapticsEnabled })
                    }
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                      prefs.hapticsEnabled ? 'bg-teal-600' : 'bg-[#cbd1c7] dark:bg-[#2a3833]'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        prefs.hapticsEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Per-Category Mutes */}
              <div className="space-y-1.5">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#7a847e] dark:text-[#7f9189] px-0.5">
                  Alert Categories
                </div>
                <div className="rounded-xl border border-[#e2e5df] dark:border-[#222d29] bg-[#fafaf8] dark:bg-[#141d1a] divide-y divide-[#e2e5df] dark:divide-[#222d29]">
                  {(Object.keys(CATEGORY_META) as AlertCategory[]).map((cat) => {
                    const meta = CATEGORY_META[cat];
                    const Icon = meta.icon;
                    const enabled = prefs.categories[cat];
                    return (
                      <div key={cat} className="px-3 py-2.5 flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon className={`h-4 w-4 shrink-0 ${enabled ? meta.tone : 'text-[#7a847e]'}`} />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#141816] dark:text-[#eef2f0] truncate">
                              {meta.label}
                            </div>
                            <div className="text-[10.5px] text-[#525c57] dark:text-[#8ea198] truncate">
                              {meta.hint}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-label={`Toggle ${meta.label} alerts`}
                          aria-checked={enabled}
                          onClick={() =>
                            onUpdatePrefs({
                              ...prefs,
                              categories: { ...prefs.categories, [cat]: !enabled },
                            })
                          }
                          className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${
                            enabled ? 'bg-teal-600' : 'bg-[#cbd1c7] dark:bg-[#2a3833]'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                              enabled ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Pending Admin Username Change Requests */}
              {showRequests && pendingRequests.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 px-0.5 flex items-center gap-1.5">
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>Pending Name Requests ({pendingRequests.length})</span>
                  </div>
                  <div className="rounded-xl border border-amber-200/80 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-500/10 divide-y divide-amber-200/60 dark:divide-amber-500/20">
                    {pendingRequests.map((req) => (
                      <div key={req.id} className="p-3 space-y-2">
                        <div className="text-xs text-[#141816] dark:text-[#eef2f0]">
                          <strong className="font-mono">{req.oldName}</strong>
                          <span className="mx-1.5 text-[#7a847e]">→</span>
                          <strong className="font-mono text-teal-700 dark:text-teal-300">
                            {req.newName}
                          </strong>
                        </div>
                        <div className="text-[10.5px] text-[#525c57] dark:text-[#8ea198]">
                          {req.discordName} · {req.newEdition === 'bedrock' ? 'Bedrock' : 'Java'}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onApproveRequest?.(req.id)}
                            className="flex-1 min-h-[32px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1"
                          >
                            <Check className="h-3 w-3" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRejectRequest?.(req.id)}
                            className="flex-1 min-h-[32px] rounded-lg border border-rose-300 dark:border-rose-500/40 bg-white dark:bg-[#19221f] text-rose-700 dark:text-rose-300 text-[11px] font-bold"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {view === 'requests' && pendingRequests.length === 0 && (
                <div className="py-10 text-center space-y-1.5 text-[#7a847e]">
                  <UserCheck className="h-6 w-6 mx-auto opacity-60" />
                  <p className="text-xs font-semibold text-[#141816] dark:text-[#eef2f0]">
                    No pending name requests
                  </p>
                  <p className="text-[11px]">Player rename approvals appear here.</p>
                </div>
              )}

              {/* Live Server Events Feed */}
              {showAlerts && (
                <div className="space-y-1.5">
                  {(showRequests && pendingRequests.length > 0) && (
                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#7a847e] dark:text-[#7f9189] px-0.5 pt-1">
                      Recent Server Events
                    </div>
                  )}
                  {events.length === 0 ? (
                    <div className="py-10 text-center space-y-1.5 text-[#7a847e]">
                      <BellOff className="h-6 w-6 mx-auto opacity-60" />
                      <p className="text-xs font-semibold text-[#141816] dark:text-[#eef2f0]">
                        All quiet right now
                      </p>
                      <p className="text-[11px] max-w-[260px] mx-auto">
                        New chat messages, joins/leaves, backup saves, and TPS/RAM warnings show up here automatically.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[#e2e5df] dark:border-[#222d29] divide-y divide-[#e2e5df] dark:divide-[#222d29] overflow-hidden">
                      {events.map((ev) => {
                        const meta = CATEGORY_META[ev.category];
                        const Icon = meta.icon;
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => {
                              onMarkRead(ev.id);
                              onNavigateTab(ev.targetTab);
                              onClose();
                            }}
                            className={`w-full text-left px-3 py-2.5 flex items-start gap-2.5 transition-colors hover:bg-[#f4f6f4] dark:hover:bg-[#17221f] ${
                              ev.read ? 'opacity-70 bg-transparent' : 'bg-teal-50/40 dark:bg-teal-500/[0.06]'
                            }`}
                          >
                            <div className="relative mt-0.5 shrink-0">
                              <Icon className={`h-4 w-4 ${meta.tone}`} />
                              {!ev.read && (
                                <span
                                  className={`absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ring-white dark:ring-[#111917] ${SEVERITY_DOT[ev.severity]}`}
                                />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#141816] dark:text-[#eef2f0] truncate">
                                  {ev.title}
                                </span>
                                <span className="shrink-0 text-[10px] font-mono tabular-nums text-[#7a847e]">
                                  {ev.timestamp}
                                </span>
                              </div>
                              <p className="text-[11.5px] text-[#525c57] dark:text-[#9cb0a7] line-clamp-2 leading-snug mt-0.5">
                                {ev.detail}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};

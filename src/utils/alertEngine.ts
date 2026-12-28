import type { ServerState, ServerStatus, TabId } from '../types/server';
import { classifyLogLine, parseChatLogLine, parseLogLineParts } from './consoleFormat';

export type AlertCategory = 'chat' | 'presence' | 'health' | 'backups' | 'errors';
export type AlertSeverity = 'info' | 'success' | 'warn' | 'critical';

export interface AlertEvent {
  id: string;
  category: AlertCategory;
  severity: AlertSeverity;
  title: string;
  detail: string;
  timestamp: string;
  createdAt: number;
  read: boolean;
  targetTab: TabId;
  playerName?: string;
}

export interface AlertPreferences {
  browserAlertsEnabled: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  volume: number; // 0.0 to 1.0
  categories: Record<AlertCategory, boolean>;
}

export interface ParsedPresenceEvent {
  id: string;
  timestamp: string;
  player: string;
  kind: 'join' | 'leave';
  raw: string;
}

export interface AlertDetectionBaseline {
  initialized: boolean;
  seenLineKeys: string[];
  lastStatus: ServerStatus | null;
  cooldowns: Record<string, number>;
}

export const ALERT_PREFS_KEY = 'mc263_alert_prefs_v1';
export const ALERT_HISTORY_KEY = 'mc263_alert_history_v1';
const MAX_HISTORY = 60;
const MAX_SEEN_KEYS = 1000;

export const DEFAULT_ALERT_PREFERENCES: AlertPreferences = {
  browserAlertsEnabled: false,
  soundEnabled: true,
  hapticsEnabled: true,
  volume: 0.45,
  categories: {
    chat: true,
    presence: true,
    health: true,
    backups: true,
    errors: true,
  },
};

export function createAlertBaseline(): AlertDetectionBaseline {
  return {
    initialized: false,
    seenLineKeys: [],
    lastStatus: null,
    cooldowns: {},
  };
}

export function loadAlertPreferences(): AlertPreferences {
  try {
    const raw = localStorage.getItem(ALERT_PREFS_KEY);
    if (!raw) return DEFAULT_ALERT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<AlertPreferences>;
    return {
      browserAlertsEnabled: Boolean(parsed.browserAlertsEnabled),
      soundEnabled: parsed.soundEnabled !== false,
      hapticsEnabled: parsed.hapticsEnabled !== false,
      volume:
        typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
          ? Math.max(0, Math.min(1, parsed.volume))
          : DEFAULT_ALERT_PREFERENCES.volume,
      categories: {
        ...DEFAULT_ALERT_PREFERENCES.categories,
        ...(parsed.categories ?? {}),
      },
    };
  } catch {
    return DEFAULT_ALERT_PREFERENCES;
  }
}

export function saveAlertPreferences(prefs: AlertPreferences): void {
  try {
    localStorage.setItem(ALERT_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAlertHistory(): AlertEvent[] {
  try {
    const raw = localStorage.getItem(ALERT_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (e) =>
          !(
            e &&
            e.category === 'backups' &&
            typeof e.detail === 'string' &&
            /^(?:System chat:\s*)?Saved the game\.?$/i.test(e.detail.trim())
          ),
      )
      .slice(0, MAX_HISTORY);
  } catch {
    return [];
  }
}

export function saveAlertHistory(events: AlertEvent[]): void {
  try {
    localStorage.setItem(ALERT_HISTORY_KEY, JSON.stringify(events.slice(0, MAX_HISTORY)));
  } catch {
    // Ignore storage quota errors
  }
}

export function parsePresenceLogLine(line: string, indexHint = 0): ParsedPresenceEvent | null {
  const cleanLine = String(line || '').replace(/§[0-9a-fk-or]/gi, '').trim();
  if (!cleanLine) return null;
  const { timestamp, source, message } = parseLogLineParts(cleanLine);
  if (source.includes('Panel/INFO') || message.startsWith('>')) return null;

  const tsClean = timestamp ? timestamp.replace(/^\[|\]$/g, '') : '';
  const body = message.replace(/^System chat:\s*/i, '').trim();

  const joinMatch = /^([A-Za-z0-9_.]{1,32})\s+joined the game\b/i.exec(body);
  if (joinMatch && joinMatch[1].toLowerCase() !== 'playitprobe') {
    return {
      id: `join-${indexHint}-${joinMatch[1]}-${tsClean}`,
      timestamp: tsClean,
      player: joinMatch[1],
      kind: 'join',
      raw: line,
    };
  }

  const leaveMatch = /^([A-Za-z0-9_.]{1,32})\s+left the game\b/i.exec(body);
  if (leaveMatch && leaveMatch[1].toLowerCase() !== 'playitprobe') {
    return {
      id: `leave-${indexHint}-${leaveMatch[1]}-${tsClean}`,
      timestamp: tsClean,
      player: leaveMatch[1],
      kind: 'leave',
      raw: line,
    };
  }

  return null;
}

function lineFingerprint(line: string): string {
  return String(line || '').replace(/§[0-9a-fk-or]/gi, '').trim().slice(0, 180);
}

function formatNowClock(nowMs: number): string {
  try {
    return new Date(nowMs).toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return new Date(nowMs).toISOString().slice(11, 19);
  }
}

function canFireCooldown(
  cooldowns: Record<string, number>,
  key: string,
  nowMs: number,
  windowMs: number,
): boolean {
  const last = cooldowns[key];
  if (last !== undefined && nowMs - last < windowMs) return false;
  cooldowns[key] = nowMs;
  return true;
}

/**
 * Pure deterministic diff engine: establishes baseline on first snapshot so page loads
 * never spam alerts for historical logs, then emits newly observed events with cooldowns.
 */
export function detectNewAlertEvents(
  baseline: AlertDetectionBaseline,
  state: ServerState | null,
  nowMs = Date.now(),
): { nextBaseline: AlertDetectionBaseline; events: AlertEvent[] } {
  if (!state) {
    return { nextBaseline: baseline, events: [] };
  }

  const rawLines = state.logs?.lines ?? [];
  const fingerprints = rawLines.map(lineFingerprint).filter(Boolean);

  if (!baseline.initialized) {
    return {
      nextBaseline: {
        initialized: true,
        seenLineKeys: fingerprints.slice(-MAX_SEEN_KEYS),
        lastStatus: state.status,
        cooldowns: {},
      },
      events: [],
    };
  }

  const seenSet = new Set(baseline.seenLineKeys);
  const cooldowns: Record<string, number> = { ...baseline.cooldowns };
  const events: AlertEvent[] = [];
  const clock = formatNowClock(nowMs);

  // 1. Server status transitions
  if (baseline.lastStatus && baseline.lastStatus !== state.status) {
    if (state.status === 'ONLINE') {
      events.push({
        id: `status-on-${nowMs}`,
        category: 'health',
        severity: 'success',
        title: 'Server Online',
        detail: `${state.online}/${state.max} players · ${state.tps ?? '—'} TPS`,
        timestamp: clock,
        createdAt: nowMs,
        read: false,
        targetTab: 'home',
      });
    } else if (state.status === 'OFFLINE') {
      events.push({
        id: `status-off-${nowMs}`,
        category: 'errors',
        severity: 'critical',
        title: 'Server Went Offline',
        detail: 'Check console logs or restart the server from Control Hub.',
        timestamp: clock,
        createdAt: nowMs,
        read: false,
        targetTab: 'console',
      });
    }
  }

  // 2. Newly appended log lines
  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    const fp = lineFingerprint(line);
    if (!fp || seenSet.has(fp)) continue;
    seenSet.add(fp);

    const chat = parseChatLogLine(line, i);
    if (chat && !chat.isSelf) {
      events.push({
        id: `ev-chat-${nowMs}-${i}`,
        category: 'chat',
        severity: 'info',
        title: chat.sender,
        detail: chat.text,
        timestamp: chat.timestamp || clock,
        createdAt: nowMs,
        read: false,
        targetTab: 'console',
        playerName: chat.sender,
      });
      continue;
    }

    const presence = parsePresenceLogLine(line, i);
    if (presence) {
      events.push({
        id: `ev-pres-${nowMs}-${i}`,
        category: 'presence',
        severity: presence.kind === 'join' ? 'success' : 'info',
        title: presence.kind === 'join' ? `${presence.player} joined` : `${presence.player} left`,
        detail:
          presence.kind === 'join'
            ? 'Player connected to the server.'
            : 'Player disconnected from the server.',
        timestamp: presence.timestamp || clock,
        createdAt: nowMs,
        read: false,
        targetTab: 'players',
        playerName: presence.player,
      });
      continue;
    }

    // Only fire for real rolling Drive snapshots — ignore vanilla Minecraft "save-all" SSD flushes.
    if (/synced to Google Drive|Snapshot Synced|\[AutoBackup\/INFO\]/i.test(line)) {
      if (canFireCooldown(cooldowns, 'backup_saved', nowMs, 120_000)) {
        events.push({
          id: `ev-bk-${nowMs}-${i}`,
          category: 'backups',
          severity: 'success',
          title: 'World Snapshot Saved',
          detail: parseLogLineParts(line).message.slice(0, 120),
          timestamp: clock,
          createdAt: nowMs,
          read: false,
          targetTab: 'backups',
        });
      }
      continue;
    }

    if (classifyLogLine(line) === 'error' && canFireCooldown(cooldowns, 'log_error', nowMs, 45_000)) {
      events.push({
        id: `ev-err-${nowMs}-${i}`,
        category: 'errors',
        severity: 'critical',
        title: 'Server Error Logged',
        detail: parseLogLineParts(line).message.slice(0, 140),
        timestamp: clock,
        createdAt: nowMs,
        read: false,
        targetTab: 'console',
      });
    }
  }

  // 3. Proactive health threshold checks (with 3-minute cooldowns)
  if (state.status === 'ONLINE') {
    if (
      typeof state.tps === 'number' &&
      state.tps > 0 &&
      state.tps < 17.0 &&
      canFireCooldown(cooldowns, 'low_tps', nowMs, 180_000)
    ) {
      events.push({
        id: `ev-tps-${nowMs}`,
        category: 'health',
        severity: 'warn',
        title: `TPS Drop (${state.tps.toFixed(1)})`,
        detail: `Tick rate dipped below 17.0 TPS (${state.mspt?.toFixed(1) ?? '—'} mspt).`,
        timestamp: clock,
        createdAt: nowMs,
        read: false,
        targetTab: 'health',
      });
    }

    if (
      typeof state.mspt === 'number' &&
      state.mspt > 45.0 &&
      canFireCooldown(cooldowns, 'high_mspt', nowMs, 180_000)
    ) {
      events.push({
        id: `ev-mspt-${nowMs}`,
        category: 'health',
        severity: 'warn',
        title: `High Tick Time (${state.mspt.toFixed(1)} ms)`,
        detail: 'Server is approaching the 50 mspt lag threshold.',
        timestamp: clock,
        createdAt: nowMs,
        read: false,
        targetTab: 'health',
      });
    }

    if (
      typeof state.vm_pct === 'number' &&
      state.vm_pct >= 85 &&
      canFireCooldown(cooldowns, 'high_ram', nowMs, 180_000)
    ) {
      events.push({
        id: `ev-ram-${nowMs}`,
        category: 'health',
        severity: 'critical',
        title: `High VM Memory (${state.vm_pct.toFixed(0)}%)`,
        detail: `${state.vm_used.toFixed(1)} / ${state.vm_total.toFixed(1)} GB used — OOM risk.`,
        timestamp: clock,
        createdAt: nowMs,
        read: false,
        targetTab: 'health',
      });
    }
  }

  return {
    nextBaseline: {
      initialized: true,
      seenLineKeys: Array.from(seenSet).slice(-MAX_SEEN_KEYS),
      lastStatus: state.status,
      cooldowns,
    },
    events,
  };
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/** Play a subtle synthesized micro-tone using Web Audio API (no external sound files). */
export function playAlertTone(
  category: AlertCategory,
  severity: AlertSeverity,
  volume = 0.45,
): void {
  const safeVol = Math.max(0.02, Math.min(0.28, volume * 0.28));
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const playNote = (freq: number, start: number, dur: number, type: OscillatorType = 'sine', gainScale = 1) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(safeVol * gainScale, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    };

    if (severity === 'critical' || category === 'errors') {
      playNote(330, now, 0.16, 'triangle', 1.0);
      playNote(262, now + 0.13, 0.24, 'triangle', 0.9);
    } else if (category === 'chat') {
      playNote(660, now, 0.09, 'sine', 0.85);
      playNote(880, now + 0.075, 0.13, 'sine', 0.7);
    } else if (category === 'presence') {
      playNote(523.25, now, 0.11, 'sine', 0.55);
    } else if (category === 'backups') {
      playNote(440, now, 0.09, 'sine', 0.45);
      playNote(587.33, now + 0.08, 0.12, 'sine', 0.4);
    } else {
      playNote(493.88, now, 0.14, 'triangle', 0.7);
    }
  } catch {
    // Ignore autoplay/context errors in restricted environments
  }
}

export function triggerAlertHaptic(severity: AlertSeverity): void {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    if (severity === 'critical') {
      navigator.vibrate([24, 40, 24]);
    } else if (severity === 'warn') {
      navigator.vibrate([18]);
    } else {
      navigator.vibrate([10]);
    }
  } catch {
    // Ignore unsupported vibration API
  }
}

export function canUseBrowserNotifications(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function fireBrowserNotification(event: AlertEvent, onFocusTab?: (tab: TabId) => void): void {
  if (!canUseBrowserNotifications()) return;
  if (Notification.permission !== 'granted') return;
  try {
    const n = new Notification(`MC 26.3 · ${event.title}`, {
      body: event.detail,
      tag: `mc263-${event.category}-${event.playerName || event.id}`,
      silent: true,
    });
    n.onclick = () => {
      try {
        window.focus();
      } catch {
        // Ignore
      }
      onFocusTab?.(event.targetTab);
      n.close();
    };
  } catch {
    // Ignore Notification API restrictions
  }
}

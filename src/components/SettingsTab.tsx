import React, { useEffect, useState } from 'react';
import { AlertTriangle, Bell, CalendarClock, Check, Copy, Link2, RefreshCw, Save, Sliders } from 'lucide-react';
import type { IdleMode, ScheduleConfig, ServerSettings, ServerStatus } from '../types/server';
import { ConfirmModal } from './ConfirmModal';

interface SettingsTabProps {
  settings: ServerSettings | null;
  loading: boolean;
  saving: boolean;
  serverStatus: ServerStatus;
  onReload: () => void;
  onSave: (next: ServerSettings, restart: boolean) => Promise<void>;
  onTestDiscord?: () => void;
  schedules?: ScheduleConfig | null;
  savingSchedules?: boolean;
  onSaveSchedules?: (next: ScheduleConfig) => Promise<void>;
  viewerUrl?: string;
  isViewer?: boolean;
}

type NumericField =
  | 'max_players'
  | 'sleep_pct'
  | 'view_distance'
  | 'sim_distance'
  | 'min_ram'
  | 'max_ram';

const RULE_TOGGLES: { key: keyof ServerSettings; label: string; hint: string }[] = [
  { key: 'allow_flight', label: 'Allow Flight', hint: 'Prevents anti-flight kick with elytra/mods' },
  { key: 'whitelist', label: 'Whitelist', hint: 'Restrict joins to approved Java/Bedrock list' },
  { key: 'pvp', label: 'PvP Combat', hint: 'Allow player-versus-player damage' },
  { key: 'keep_inventory', label: 'Keep Inventory', hint: 'Retain items & XP on death' },
  { key: 'nether', label: 'Nether Portals', hint: 'Enable Nether dimension access' },
  { key: 'monsters', label: 'Spawn Monsters', hint: 'Natural hostile mob spawning' },
  { key: 'cmd_blocks', label: 'Command Blocks', hint: 'Enable command block execution' },
  { key: 'mob_griefing', label: 'Mob Griefing', hint: 'Allow creepers/endermen block changes' },
];

const DISCORD_TOGGLES: {
  key: 'discord_notify_lifecycle' | 'discord_notify_join_leave' | 'discord_notify_backups';
  defaultVal: boolean;
  label: string;
  hint: string;
}[] = [
  {
    key: 'discord_notify_lifecycle',
    defaultVal: true,
    label: 'Online / Stop / Crash',
    hint: 'Post embeds when the server comes online, syncs stop, or crashes',
  },
  {
    key: 'discord_notify_join_leave',
    defaultVal: true,
    label: 'Player Join & Leave',
    hint: 'Announce Java & Bedrock player sessions (ignores PlayitProbe)',
  },
  {
    key: 'discord_notify_backups',
    defaultVal: false,
    label: 'Backup Synced Alerts',
    hint: 'Post an embed whenever manual or 15m auto-backups finish uploading',
  },
];

export const SettingsTab: React.FC<SettingsTabProps> = ({
  settings,
  loading,
  saving,
  serverStatus,
  onReload,
  onSave,
  onTestDiscord,
  schedules = null,
  savingSchedules = false,
  onSaveSchedules,
  viewerUrl = '',
  isViewer = false,
}) => {
  const [schedDraft, setSchedDraft] = useState<ScheduleConfig>({
    auto_restart_hours: 0,
    stop_warning_min: 10,
    weather_clear_min: 0,
    announce_min: 0,
    announce_text: 'Use /sethome or check your map! Backup syncs run automatically.',
  });
  const [copiedViewer, setCopiedViewer] = useState(false);

  useEffect(() => {
    if (schedules) {
      setSchedDraft({ ...schedules });
    }
  }, [schedules]);

  if (isViewer) {
    return (
      <div className="rounded-2xl border border-sky-700/25 dark:border-sky-400/35 bg-sky-50 dark:bg-sky-500/10 p-6 text-center space-y-2">
        <div className="text-base font-bold text-sky-900 dark:text-sky-200">
          Server Configuration Is Admin-Only
        </div>
        <p className="text-xs sm:text-sm text-sky-800/80 dark:text-sky-300/80 max-w-md mx-auto">
          You are connected with a Read-Only Friend Link. Rules, JVM memory, Discord secrets, and scheduled restarts cannot be viewed or edited here.
        </p>
      </div>
    );
  }
  const [draft, setDraft] = useState<ServerSettings | null>(settings);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [numInputs, setNumInputs] = useState<Partial<Record<NumericField, string>>>({});

  useEffect(() => {
    if (settings) {
      setDraft(settings);
      setNumInputs({});
    }
  }, [settings]);

  if (loading && !draft) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-8 text-center text-sm text-[#525c57] dark:text-[#94a39c]">
        Loading server configuration...
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-8 text-center space-y-3">
        <p className="text-sm text-[#141816] dark:text-[#eef2f0]">
          Unable to load server settings.
        </p>
        <button
          type="button"
          onClick={onReload}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-600 px-4 py-2 text-xs font-bold text-white"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  const updateField = <K extends keyof ServerSettings>(key: K, val: ServerSettings[K]) => {
    setDraft((prev) => (prev ? { ...prev, [key]: val } : prev));
  };

  const getNumInput = (key: NumericField) => numInputs[key] ?? String(draft[key]);

  const handleNumChange = (key: NumericField, raw: string) => {
    setNumInputs((prev) => ({ ...prev, [key]: raw }));
  };

  const commitNumField = (key: NumericField, min: number, max: number) => {
    const raw = numInputs[key];
    if (raw === undefined) return;
    const parsed = Number(raw.trim());
    const valid = Number.isFinite(parsed) && raw.trim() !== '';
    const clamped = valid ? Math.min(max, Math.max(min, Math.trunc(parsed))) : draft[key];
    updateField(key, clamped);
    setNumInputs((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const buildNormalizedDraft = (): ServerSettings => {
    const clamp = (key: NumericField, min: number, max: number) => {
      const raw = numInputs[key];
      if (raw !== undefined && raw.trim() !== '') {
        const parsed = Number(raw.trim());
        if (Number.isFinite(parsed)) {
          return Math.min(max, Math.max(min, Math.trunc(parsed)));
        }
      }
      return Math.min(max, Math.max(min, Math.trunc(draft[key])));
    };
    const maxRam = clamp('max_ram', 2, 11);
    const minRam = Math.min(maxRam, clamp('min_ram', 1, 11));
    return {
      ...draft,
      max_players: clamp('max_players', 1, 100),
      sleep_pct: clamp('sleep_pct', 0, 100),
      view_distance: clamp('view_distance', 3, 32),
      sim_distance: clamp('sim_distance', 3, 32),
      min_ram: minRam,
      max_ram: maxRam,
    };
  };

  const handleSaveAndSyncClick = () => {
    const next = buildNormalizedDraft();
    setDraft(next);
    setNumInputs({});
    if (serverStatus !== 'OFFLINE') {
      setConfirmRestart(true);
    } else {
      onSave(next, true);
    }
  };

  const liveMaxRam =
    numInputs.max_ram !== undefined ? Number(numInputs.max_ram) || draft.max_ram : draft.max_ram;
  const ramWarning = liveMaxRam >= 9;

  const fieldClass =
    'w-full min-h-[46px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] px-3.5 py-2.5 text-sm text-[#141816] dark:text-white focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20';

  const labelClass =
    'block text-xs sm:text-sm font-semibold text-[#141816] dark:text-[#eef2f0] mb-1.5';

  const renderSwitchCard = (
    key: keyof ServerSettings,
    label: string,
    hint: string,
    checked: boolean,
  ) => (
    <button
      key={String(key)}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => updateField(key, !checked as ServerSettings[typeof key])}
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
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-teal-700 dark:bg-teal-500' : 'bg-[#cfd4cb] dark:bg-[#2a3530]'
        }`}
      >
        <span
          className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5.5' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  );

  return (
    <div className="space-y-4">
      <section
        aria-label="Server configuration form"
        className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-4.5 w-4.5 text-teal-700 dark:text-teal-400" />
            <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
              Server &amp; Colab Settings
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {onTestDiscord && (
              <button
                type="button"
                onClick={onTestDiscord}
                disabled={loading || saving}
                title="Send a test alert to DISCORD_WEBHOOK_URL configured in Colab"
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/15 px-3.5 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-colors"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>Test Discord</span>
              </button>
            )}

            <button
              type="button"
              onClick={onReload}
              disabled={loading || saving}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-3.5 py-2 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29] transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Reload</span>
            </button>
          </div>
        </div>

        <div className="divide-y divide-[#e2e5df] dark:divide-[#232c28]">
          {/* Section 1: Access & Idle Policy */}
          <div className="p-4 sm:p-5 space-y-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                1. Access &amp; Idle Policy
              </h3>
              <p className="text-xs text-[#525c57] dark:text-[#94a39c] mt-0.5">
                Core authentication, Colab auto-sleep behavior, and gameplay limits.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label htmlFor="cfg-auth" className={labelClass}>
                  Auth Mode
                </label>
                <select
                  id="cfg-auth"
                  value={draft.online_mode ? 'official' : 'cracked'}
                  onChange={(e) => updateField('online_mode', e.target.value === 'official')}
                  className={fieldClass}
                >
                  <option value="cracked">Cracked (Offline + Floodgate)</option>
                  <option value="official">Official (Mojang Auth)</option>
                </select>
              </div>

              <div>
                <label htmlFor="cfg-idle" className={labelClass}>
                  Colab Idle Mode
                </label>
                <select
                  id="cfg-idle"
                  value={draft.idle_mode}
                  onChange={(e) => updateField('idle_mode', e.target.value as IdleMode)}
                  className={fieldClass}
                >
                  <option value="pause">Pause 60s (Empty Sleep)</option>
                  <option value="always">Always Run</option>
                  <option value="40m">40m Empty Auto-Stop</option>
                </select>
              </div>

              <div>
                <label htmlFor="cfg-gamemode" className={labelClass}>
                  Default Gamemode
                </label>
                <select
                  id="cfg-gamemode"
                  value={draft.gamemode}
                  onChange={(e) =>
                    updateField('gamemode', e.target.value as ServerSettings['gamemode'])
                  }
                  className={fieldClass}
                >
                  <option value="survival">Survival</option>
                  <option value="creative">Creative</option>
                  <option value="adventure">Adventure</option>
                  <option value="spectator">Spectator</option>
                </select>
              </div>

              <div>
                <label htmlFor="cfg-difficulty" className={labelClass}>
                  Difficulty
                </label>
                <select
                  id="cfg-difficulty"
                  value={draft.difficulty}
                  onChange={(e) =>
                    updateField('difficulty', e.target.value as ServerSettings['difficulty'])
                  }
                  className={fieldClass}
                >
                  <option value="peaceful">Peaceful</option>
                  <option value="easy">Easy</option>
                  <option value="normal">Normal</option>
                  <option value="hard">Hard</option>
                </select>
              </div>

              <div>
                <label htmlFor="cfg-max-players" className={labelClass}>
                  Max Players
                </label>
                <input
                  id="cfg-max-players"
                  type="number"
                  min={1}
                  max={100}
                  value={getNumInput('max_players')}
                  onChange={(e) => handleNumChange('max_players', e.target.value)}
                  onBlur={() => commitNumField('max_players', 1, 100)}
                  className={`${fieldClass} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="cfg-sleep" className={labelClass}>
                  Players Sleeping % (0–100)
                </label>
                <input
                  id="cfg-sleep"
                  type="number"
                  min={0}
                  max={100}
                  value={getNumInput('sleep_pct')}
                  onChange={(e) => handleNumChange('sleep_pct', e.target.value)}
                  onBlur={() => commitNumField('sleep_pct', 0, 100)}
                  className={`${fieldClass} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="cfg-view" className={labelClass}>
                  View Distance (chunks)
                </label>
                <input
                  id="cfg-view"
                  type="number"
                  min={3}
                  max={32}
                  value={getNumInput('view_distance')}
                  onChange={(e) => handleNumChange('view_distance', e.target.value)}
                  onBlur={() => commitNumField('view_distance', 3, 32)}
                  className={`${fieldClass} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="cfg-sim" className={labelClass}>
                  Simulation Distance (chunks)
                </label>
                <input
                  id="cfg-sim"
                  type="number"
                  min={3}
                  max={32}
                  value={getNumInput('sim_distance')}
                  onChange={(e) => handleNumChange('sim_distance', e.target.value)}
                  onBlur={() => commitNumField('sim_distance', 3, 32)}
                  className={`${fieldClass} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="cfg-motd" className={labelClass}>
                  Server MOTD
                </label>
                <input
                  id="cfg-motd"
                  type="text"
                  value={draft.motd}
                  onChange={(e) => updateField('motd', e.target.value)}
                  className={fieldClass}
                />
              </div>
            </div>
          </div>

          {/* Section 2: World & Memory */}
          <div className="p-4 sm:p-5 space-y-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                2. World &amp; JVM Memory Allocation
              </h3>
              <p className="text-xs text-[#525c57] dark:text-[#94a39c] mt-0.5">
                Colab provides 12.7 GB total VM RAM shared with Linux, Playit, and Geyser.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 max-w-xl">
              <div>
                <label htmlFor="cfg-min-ram" className={labelClass}>
                  Min RAM GB (1–11)
                </label>
                <input
                  id="cfg-min-ram"
                  type="number"
                  min={1}
                  max={11}
                  value={getNumInput('min_ram')}
                  onChange={(e) => handleNumChange('min_ram', e.target.value)}
                  onBlur={() => commitNumField('min_ram', 1, 11)}
                  className={`${fieldClass} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="cfg-max-ram" className={labelClass}>
                  Max RAM GB (2–11)
                </label>
                <input
                  id="cfg-max-ram"
                  type="number"
                  min={2}
                  max={11}
                  value={getNumInput('max_ram')}
                  onChange={(e) => handleNumChange('max_ram', e.target.value)}
                  onBlur={() => commitNumField('max_ram', 2, 11)}
                  className={`${fieldClass} font-mono tabular-nums`}
                />
              </div>
            </div>

            {ramWarning && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-amber-700/30 dark:border-amber-400/40 bg-amber-50 dark:bg-amber-500/15 px-3.5 py-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200 max-w-xl"
              >
                <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
                <span>
                  <strong>OOM Warning:</strong> Setting Max RAM to {draft.max_ram} GB leaves minimal
                  headroom for Linux, Playit, and Geyser on a 12.7 GB Colab VM (7–8 GB recommended).
                </span>
              </div>
            )}
          </div>

          {/* Section 3: World Rules (Accessible Switch Toggles) */}
          <div className="p-4 sm:p-5 space-y-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                3. World Rules
              </h3>
              <p className="text-xs text-[#525c57] dark:text-[#94a39c] mt-0.5">
                Tap any toggle to enable or disable world behavior.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {RULE_TOGGLES.map((rule) =>
                renderSwitchCard(rule.key, rule.label, rule.hint, Boolean(draft[rule.key])),
              )}
            </div>
          </div>

          {/* Section 4: Discord Webhook Alerts */}
          <div className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                    4. Discord Webhook Alerts
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                      draft.discord_configured
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                        : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
                    }`}
                  >
                    {draft.discord_configured
                      ? `Connected (${draft.discord_source === 'secret' ? 'Colab Secret' : 'Colab Form'})`
                      : 'Not Configured in Colab'}
                  </span>
                </div>
                <p className="text-xs text-[#525c57] dark:text-[#94a39c] mt-0.5">
                  Toggle alert categories live. Webhook URL stays encrypted in Colab Secrets (or form Section 10).
                </p>
              </div>

              {onTestDiscord && (
                <button
                  type="button"
                  onClick={onTestDiscord}
                  disabled={loading || saving}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/15 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-colors"
                >
                  <Bell className="h-3.5 w-3.5" />
                  <span>Send Test Alert</span>
                </button>
              )}
            </div>

            {!draft.discord_configured && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                <div className="font-bold">How to connect Discord in 60 seconds (Free):</div>
                <div>
                  1. In Discord: Channel Settings → Integrations → Webhooks → New Webhook → Copy URL.
                </div>
                <div>
                  2. In Google Colab: open the left sidebar <strong>Secrets (key icon)</strong> → add{' '}
                  <code>DISCORD_WEBHOOK_URL</code> and turn on Notebook access (or paste in form Section 10).
                </div>
                <div>
                  3. Re-run the Colab cell once, then click <strong>Send Test Alert</strong> above.
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {DISCORD_TOGGLES.map((item) =>
                renderSwitchCard(
                  item.key,
                  item.label,
                  item.hint,
                  draft[item.key] ?? item.defaultVal,
                ),
              )}
            </div>
          </div>

          {/* Save Footer */}
          <div className="p-4 sm:p-5 bg-[#f9faf8] dark:bg-[#111614] flex flex-col sm:flex-row sm:items-center sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                const next = buildNormalizedDraft();
                setDraft(next);
                setNumInputs({});
                onSave(next, false);
              }}
              disabled={saving || isViewer}
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-blue-700/25 dark:border-sky-400/35 bg-blue-50 dark:bg-sky-500/15 px-4 py-2.5 text-sm font-bold text-blue-800 dark:text-sky-300 hover:bg-blue-100 dark:hover:bg-sky-500/25 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Check className="h-4 w-4" />
              <span>Apply Rules &amp; Alerts Live</span>
            </button>

            <button
              type="button"
              onClick={handleSaveAndSyncClick}
              disabled={saving || isViewer}
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-5 py-2.5 text-sm font-bold text-white transition-colors disabled:opacity-50 whitespace-nowrap shadow-sm"
            >
              <Save className="h-4 w-4" />
              <span>Save &amp; Sync to Drive</span>
            </button>
          </div>
        </div>
      </section>

      {/* 5. Scheduled Automations & Auto-Announcements */}
      {!isViewer && onSaveSchedules && (
        <section
          aria-label="Scheduled Tasks & Broadcasts"
          className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] overflow-hidden"
        >
          <div className="p-4 sm:p-5 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700/10 dark:bg-teal-400/15 border border-teal-700/20 dark:border-teal-400/25 text-teal-700 dark:text-teal-300">
                <CalendarClock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
                  5. Scheduled Tasks &amp; Auto-Announcements
                </h2>
                <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
                  Executed automatically by the Colab watchdog with 0 extra mods or RAM
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  key: 'auto_restart_hours' as const,
                  label: 'Auto-Restart (hours)',
                  hint: '0 = disabled (recommended 4–8h for leaks)',
                  max: 24,
                },
                {
                  key: 'stop_warning_min' as const,
                  label: 'Stop Warning (min)',
                  hint: 'Warn players before Colab idle shutdown',
                  max: 60,
                },
                {
                  key: 'weather_clear_min' as const,
                  label: 'Weather Clear (min)',
                  hint: '0 = disabled · Clear rain every N min',
                  max: 1440,
                },
                {
                  key: 'announce_min' as const,
                  label: 'Broadcast Interval (min)',
                  hint: '0 = disabled · Repeat /say announcement',
                  max: 1440,
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="block rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] p-3"
                >
                  <div className="text-xs font-bold text-[#141816] dark:text-[#eef2f0]">
                    {item.label}
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={item.max}
                    value={schedDraft[item.key]}
                    onChange={(e) => {
                      const val = Math.max(0, Math.min(item.max, Number(e.target.value) || 0));
                      setSchedDraft((prev) => ({ ...prev, [item.key]: val }));
                    }}
                    className="mt-2 w-full rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-3 py-1.5 text-sm font-mono font-semibold text-[#141816] dark:text-white"
                  />
                  <div className="mt-1 text-[11px] text-[#525c57] dark:text-[#94a39c]">
                    {item.hint}
                  </div>
                </label>
              ))}
            </div>

            <label className="block rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] p-3">
              <div className="text-xs font-bold text-[#141816] dark:text-[#eef2f0]">
                Auto-Announcement Message
              </div>
              <input
                type="text"
                maxLength={200}
                value={schedDraft.announce_text}
                onChange={(e) =>
                  setSchedDraft((prev) => ({ ...prev, announce_text: e.target.value }))
                }
                placeholder="Reminder shown via server /say..."
                className="mt-2 w-full rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-3 py-2 text-sm text-[#141816] dark:text-white"
              />
            </label>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onSaveSchedules(schedDraft)}
                disabled={savingSchedules}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 px-4 py-2 text-xs sm:text-sm font-bold text-white dark:text-[#0b0e0d] transition-colors disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                <span>{savingSchedules ? 'Saving Schedules...' : 'Save Schedules'}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 6. Read-Only Friend Viewer Link */}
      {!isViewer && viewerUrl && (
        <section
          aria-label="Read-Only Friend Viewer Link"
          className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-700 dark:text-sky-300">
              <Link2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
                6. Read-Only Friend Viewer Link
              </h2>
              <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
                Share this URL with friends to let them inspect TPS, online players, world radar, and inventory — with all admin controls disabled server-side.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              readOnly
              aria-label="Read-only friend viewer link"
              value={viewerUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="flex-1 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] px-3.5 py-2.5 text-xs font-mono text-[#141816] dark:text-[#eef2f0]"
            />
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(viewerUrl);
                  setCopiedViewer(true);
                  setTimeout(() => setCopiedViewer(false), 2000);
                } catch {
                  // clipboard fallback not needed when input is selectable
                }
              }}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-700/25 dark:border-sky-400/35 bg-sky-50 dark:bg-sky-500/15 px-4 py-2 text-xs font-bold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-500/25 transition-colors whitespace-nowrap"
            >
              {copiedViewer ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copiedViewer ? 'Copied Link' : 'Copy Friend Link'}</span>
            </button>
          </div>
        </section>
      )}

      <ConfirmModal
        open={confirmRestart}
        title="Save Settings & Restart Server?"
        description="The server is currently running. Saving server.properties, JVM heap, and Drive sync will restart the Minecraft server and briefly disconnect online players."
        confirmLabel="Save, Sync & Restart"
        tone="warning"
        busy={saving}
        onCancel={() => setConfirmRestart(false)}
        onConfirm={async () => {
          setConfirmRestart(false);
          const next = buildNormalizedDraft();
          setDraft(next);
          setNumInputs({});
          await onSave(next, true);
        }}
      />
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, RefreshCw, Save, Sliders } from 'lucide-react';
import type { IdleMode, ServerSettings, ServerStatus } from '../types/server';
import { ConfirmModal } from './ConfirmModal';

interface SettingsTabProps {
  settings: ServerSettings | null;
  loading: boolean;
  saving: boolean;
  serverStatus: ServerStatus;
  onReload: () => void;
  onSave: (next: ServerSettings, restart: boolean) => Promise<void>;
}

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

export const SettingsTab: React.FC<SettingsTabProps> = ({
  settings,
  loading,
  saving,
  serverStatus,
  onReload,
  onSave,
}) => {
  const [draft, setDraft] = useState<ServerSettings | null>(settings);
  const [confirmRestart, setConfirmRestart] = useState(false);

  useEffect(() => {
    if (settings) {
      setDraft(settings);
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

  const handleSaveAndSyncClick = () => {
    if (serverStatus !== 'OFFLINE') {
      setConfirmRestart(true);
    } else {
      onSave(draft, true);
    }
  };

  const ramWarning = draft.max_ram >= 9;

  const fieldClass =
    'w-full min-h-[46px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] px-3.5 py-2.5 text-sm text-[#141816] dark:text-white focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20';

  const labelClass =
    'block text-xs sm:text-sm font-semibold text-[#141816] dark:text-[#eef2f0] mb-1.5';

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
                  value={draft.max_players}
                  onChange={(e) => updateField('max_players', Number(e.target.value) || 1)}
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
                  value={draft.sleep_pct}
                  onChange={(e) =>
                    updateField(
                      'sleep_pct',
                      Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                    )
                  }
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
                  value={draft.view_distance}
                  onChange={(e) => updateField('view_distance', Number(e.target.value) || 8)}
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
                  value={draft.sim_distance}
                  onChange={(e) => updateField('sim_distance', Number(e.target.value) || 6)}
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
                  value={draft.min_ram}
                  onChange={(e) =>
                    updateField('min_ram', Math.min(11, Math.max(1, Number(e.target.value) || 1)))
                  }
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
                  value={draft.max_ram}
                  onChange={(e) =>
                    updateField('max_ram', Math.min(11, Math.max(2, Number(e.target.value) || 2)))
                  }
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
              {RULE_TOGGLES.map((rule) => {
                const checked = Boolean(draft[rule.key]);
                return (
                  <button
                    key={rule.key}
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    onClick={() =>
                      updateField(rule.key, !checked as ServerSettings[typeof rule.key])
                    }
                    className={`min-h-[60px] text-left flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                      checked
                        ? 'border-teal-700/35 dark:border-teal-400/35 bg-teal-50/60 dark:bg-teal-500/10'
                        : 'border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] hover:border-[#cfd4cb] dark:hover:border-[#323e39]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#141816] dark:text-white">
                        {rule.label}
                      </div>
                      <div className="text-xs text-[#525c57] dark:text-[#94a39c] mt-0.5 leading-snug">
                        {rule.hint}
                      </div>
                    </div>

                    <span
                      aria-hidden="true"
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                        checked
                          ? 'bg-teal-700 dark:bg-teal-500'
                          : 'bg-[#cfd4cb] dark:bg-[#2a3530]'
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
              })}
            </div>
          </div>

          {/* Save Footer */}
          <div className="p-4 sm:p-5 bg-[#f9faf8] dark:bg-[#111614] flex flex-col sm:flex-row sm:items-center sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={() => onSave(draft, false)}
              disabled={saving}
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-blue-700/25 dark:border-sky-400/35 bg-blue-50 dark:bg-sky-500/15 px-4 py-2.5 text-sm font-bold text-blue-800 dark:text-sky-300 hover:bg-blue-100 dark:hover:bg-sky-500/25 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Check className="h-4 w-4" />
              <span>Apply Game Rules Live</span>
            </button>

            <button
              type="button"
              onClick={handleSaveAndSyncClick}
              disabled={saving}
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-5 py-2.5 text-sm font-bold text-white transition-colors disabled:opacity-50 whitespace-nowrap shadow-sm"
            >
              <Save className="h-4 w-4" />
              <span>Save &amp; Sync to Drive</span>
            </button>
          </div>
        </div>
      </section>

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
          await onSave(draft, true);
        }}
      />
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Check, Gamepad2, RefreshCw, Save } from 'lucide-react';
import type { ServerSettings, ServerStatus } from '../types/server';
import { ConfirmModal } from './ConfirmModal';
import { ProgressActionButton } from './MotionPrimitives';
import {
  AdminOnlyCard,
  FIELD_CLASS,
  LABEL_CLASS,
  SettingsLoadGate,
  SwitchCard,
} from './SettingsShared';

interface GameplayTabProps {
  settings: ServerSettings | null;
  loading: boolean;
  saving: boolean;
  serverStatus: ServerStatus;
  onReload: () => void;
  onSave: (next: ServerSettings, restart: boolean) => Promise<void>;
  isViewer?: boolean;
}

type GameplayNumericField = 'max_players' | 'sleep_pct' | 'view_distance' | 'sim_distance';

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

export const GameplayTab: React.FC<GameplayTabProps> = ({
  settings,
  loading,
  saving,
  serverStatus,
  onReload,
  onSave,
  isViewer = false,
}) => {
  const [draft, setDraft] = useState<ServerSettings | null>(settings);
  const [numInputs, setNumInputs] = useState<Partial<Record<GameplayNumericField, string>>>({});
  const [confirmRestart, setConfirmRestart] = useState(false);

  useEffect(() => {
    if (settings) {
      setDraft(settings);
      setNumInputs({});
    }
  }, [settings]);

  if (isViewer) {
    return (
      <AdminOnlyCard
        title="Gameplay &amp; World Rules Are Admin-Only"
        description="You are connected with a Read-Only Friend Link. Auth mode, difficulty, view distance, and game rules cannot be modified here."
      />
    );
  }

  if (!draft) {
    return <SettingsLoadGate loading={loading} onReload={onReload} label="gameplay settings" />;
  }

  const updateField = <K extends keyof ServerSettings>(key: K, val: ServerSettings[K]) => {
    setDraft((prev) => (prev ? { ...prev, [key]: val } : prev));
  };

  const getNumInput = (key: GameplayNumericField) => numInputs[key] ?? String(draft[key]);

  const commitNumField = (key: GameplayNumericField, min: number, max: number) => {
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
    const clamp = (key: GameplayNumericField, min: number, max: number) => {
      const raw = numInputs[key];
      if (raw !== undefined && raw.trim() !== '') {
        const parsed = Number(raw.trim());
        if (Number.isFinite(parsed)) return Math.min(max, Math.max(min, Math.trunc(parsed)));
      }
      return Math.min(max, Math.max(min, Math.trunc(draft[key])));
    };
    return {
      ...(settings ?? draft),
      online_mode: draft.online_mode,
      gamemode: draft.gamemode,
      difficulty: draft.difficulty,
      motd: draft.motd,
      max_players: clamp('max_players', 1, 100),
      sleep_pct: clamp('sleep_pct', 0, 100),
      view_distance: clamp('view_distance', 3, 32),
      sim_distance: clamp('sim_distance', 3, 32),
      allow_flight: draft.allow_flight,
      whitelist: draft.whitelist,
      pvp: draft.pvp,
      keep_inventory: draft.keep_inventory,
      nether: draft.nether,
      monsters: draft.monsters,
      cmd_blocks: draft.cmd_blocks,
      mob_griefing: draft.mob_griefing,
    };
  };

  const handleSaveAndRestartClick = () => {
    const next = buildNormalizedDraft();
    setDraft(next);
    setNumInputs({});
    if (serverStatus !== 'OFFLINE') {
      setConfirmRestart(true);
    } else {
      void onSave(next, true);
    }
  };

  return (
    <div className="space-y-4">
      <section
        aria-label="Gameplay and world rules"
        className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] overflow-hidden"
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700/10 dark:bg-teal-400/15 border border-teal-700/20 dark:border-teal-400/25 text-teal-700 dark:text-teal-300">
              <Gamepad2 className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
                Gameplay &amp; World Rules
              </h2>
              <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
                Auth mode, difficulty, chunk distances, MOTD, and live gamerule switches
              </p>
            </div>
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
          <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="cfg-auth" className={LABEL_CLASS}>
                Auth Mode
              </label>
              <select
                id="cfg-auth"
                value={draft.online_mode ? 'official' : 'cracked'}
                onChange={(e) => updateField('online_mode', e.target.value === 'official')}
                className={FIELD_CLASS}
              >
                <option value="cracked">Cracked (Offline + Floodgate)</option>
                <option value="official">Official (Mojang Auth)</option>
              </select>
            </div>

            <div>
              <label htmlFor="cfg-gamemode" className={LABEL_CLASS}>
                Default Gamemode
              </label>
              <select
                id="cfg-gamemode"
                value={draft.gamemode}
                onChange={(e) =>
                  updateField('gamemode', e.target.value as ServerSettings['gamemode'])
                }
                className={FIELD_CLASS}
              >
                <option value="survival">Survival</option>
                <option value="creative">Creative</option>
                <option value="adventure">Adventure</option>
                <option value="spectator">Spectator</option>
              </select>
            </div>

            <div>
              <label htmlFor="cfg-difficulty" className={LABEL_CLASS}>
                Difficulty
              </label>
              <select
                id="cfg-difficulty"
                value={draft.difficulty}
                onChange={(e) =>
                  updateField('difficulty', e.target.value as ServerSettings['difficulty'])
                }
                className={FIELD_CLASS}
              >
                <option value="peaceful">Peaceful</option>
                <option value="easy">Easy</option>
                <option value="normal">Normal</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            <div>
              <label htmlFor="cfg-max-players" className={LABEL_CLASS}>
                Max Players
              </label>
              <input
                id="cfg-max-players"
                type="number"
                min={1}
                max={100}
                value={getNumInput('max_players')}
                onChange={(e) => setNumInputs((p) => ({ ...p, max_players: e.target.value }))}
                onBlur={() => commitNumField('max_players', 1, 100)}
                className={`${FIELD_CLASS} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="cfg-view" className={LABEL_CLASS}>
                View Distance (chunks)
              </label>
              <input
                id="cfg-view"
                type="number"
                min={3}
                max={32}
                value={getNumInput('view_distance')}
                onChange={(e) => setNumInputs((p) => ({ ...p, view_distance: e.target.value }))}
                onBlur={() => commitNumField('view_distance', 3, 32)}
                className={`${FIELD_CLASS} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="cfg-sim" className={LABEL_CLASS}>
                Simulation Distance (chunks)
              </label>
              <input
                id="cfg-sim"
                type="number"
                min={3}
                max={32}
                value={getNumInput('sim_distance')}
                onChange={(e) => setNumInputs((p) => ({ ...p, sim_distance: e.target.value }))}
                onBlur={() => commitNumField('sim_distance', 3, 32)}
                className={`${FIELD_CLASS} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="cfg-sleep" className={LABEL_CLASS}>
                Players Sleeping % (0–100)
              </label>
              <input
                id="cfg-sleep"
                type="number"
                min={0}
                max={100}
                value={getNumInput('sleep_pct')}
                onChange={(e) => setNumInputs((p) => ({ ...p, sleep_pct: e.target.value }))}
                onBlur={() => commitNumField('sleep_pct', 0, 100)}
                className={`${FIELD_CLASS} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="cfg-motd" className={LABEL_CLASS}>
                Server MOTD
              </label>
              <input
                id="cfg-motd"
                type="text"
                value={draft.motd}
                onChange={(e) => updateField('motd', e.target.value)}
                className={FIELD_CLASS}
              />
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              World Rules
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {RULE_TOGGLES.map((rule) => (
                <SwitchCard
                  key={String(rule.key)}
                  label={rule.label}
                  hint={rule.hint}
                  checked={Boolean(draft[rule.key])}
                  onToggle={() =>
                    updateField(rule.key, !Boolean(draft[rule.key]) as ServerSettings[typeof rule.key])
                  }
                />
              ))}
            </div>
          </div>

          <div className="p-4 sm:p-5 bg-[#f9faf8] dark:bg-[#111614] flex flex-col sm:flex-row sm:items-center sm:justify-end gap-2.5">
            <ProgressActionButton
              type="button"
              busy={saving}
              idleIcon={<Check className="h-4 w-4" />}
              idleLabel="Apply Rules Live"
              busyLabel="Applying…"
              doneLabel="Applied"
              onClick={() => {
                const next = buildNormalizedDraft();
                setDraft(next);
                setNumInputs({});
                void onSave(next, false);
              }}
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-blue-700/25 dark:border-sky-400/35 bg-blue-50 dark:bg-sky-500/15 px-4 py-2.5 text-sm font-bold text-blue-800 dark:text-sky-300 hover:bg-blue-100 dark:hover:bg-sky-500/25 transition-colors disabled:opacity-50 whitespace-nowrap"
            />

            <ProgressActionButton
              type="button"
              magnetic
              busy={saving}
              idleIcon={<Save className="h-4 w-4" />}
              idleLabel="Save & Sync to Drive"
              busyLabel="Syncing…"
              doneLabel="Synced"
              onClick={handleSaveAndRestartClick}
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-5 py-2.5 text-sm font-bold text-white transition-colors disabled:opacity-50 whitespace-nowrap shadow-sm"
            />
          </div>
        </div>
      </section>

      <ConfirmModal
        open={confirmRestart}
        title="Save Gameplay Settings & Restart?"
        description="The server is currently running. Saving server.properties changes and syncing Drive will briefly restart Minecraft."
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

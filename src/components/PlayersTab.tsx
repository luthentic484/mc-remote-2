import React, { useMemo, useState } from 'react';
import {
  Ban,
  Eye,
  ListChecks,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import type {
  ActionName,
  PlayerDetailResponse,
  PlayersOverviewResponse,
  ServerState,
} from '../types/server';
import { formatPlaytime } from '../utils/playerFormat';
import { ConfirmModal } from './ConfirmModal';
import { PlayerInspectorModal } from './PlayerInspectorModal';

interface PlayersTabProps {
  state: ServerState;
  overview: PlayersOverviewResponse | null;
  loadingOverview: boolean;
  onRefreshOverview: () => void;
  onInspectPlayer: (player: { uuid?: string; name?: string; sync?: boolean }) => void;
  inspectorOpen: boolean;
  inspectorLoading: boolean;
  inspectorError: string | null;
  inspectorDetail: PlayerDetailResponse | null;
  onCloseInspector: () => void;
  onAction: (action: ActionName, cmd?: string) => Promise<void> | void;
}

type DirectoryTab = 'known' | 'whitelist' | 'ops' | 'banned';

interface PendingModConfirm {
  kind: 'kick' | 'ban';
  target: string;
}

export const PlayersTab: React.FC<PlayersTabProps> = ({
  state,
  overview,
  loadingOverview,
  onRefreshOverview,
  onInspectPlayer,
  inspectorOpen,
  inspectorLoading,
  inspectorError,
  inspectorDetail,
  onCloseInspector,
  onAction,
}) => {
  const [target, setTarget] = useState('');
  const [wlMode, setWlMode] = useState<'java' | 'bedrock'>('java');
  const [confirmAction, setConfirmAction] = useState<PendingModConfirm | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirTab, setDirTab] = useState<DirectoryTab>('known');
  const [search, setSearch] = useState('');

  const trimmed = target.trim();
  const isOffline = state.status === 'OFFLINE';

  const runCmd = async (cmd: string) => {
    setBusy(true);
    try {
      await onAction('cmd', cmd);
    } finally {
      setBusy(false);
    }
  };

  const handleWhitelist = async (op: 'add' | 'remove') => {
    if (!trimmed) return;
    const prefix = wlMode === 'bedrock' ? 'fwhitelist' : 'whitelist';
    await runCmd(`${prefix} ${op} ${trimmed}`);
  };

  const filteredKnown = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = overview?.known ?? [];
    if (!q) return list;
    return list.filter((p) => p.name.toLowerCase().includes(q) || p.uuid.toLowerCase().includes(q));
  }, [overview?.known, search]);

  const filteredWhitelist = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = overview?.whitelist ?? [];
    if (!q) return list;
    return list.filter((p) => p.name.toLowerCase().includes(q));
  }, [overview?.whitelist, search]);

  const filteredOps = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = overview?.ops ?? [];
    if (!q) return list;
    return list.filter((p) => p.name.toLowerCase().includes(q));
  }, [overview?.ops, search]);

  const filteredBanned = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = overview?.banned ?? [];
    if (!q) return list;
    return list.filter(
      (p) => p.name.toLowerCase().includes(q) || p.reason.toLowerCase().includes(q),
    );
  }, [overview?.banned, search]);

  return (
    <div className="space-y-4">
      {/* Online Players Card */}
      <section className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Users className="h-4.5 w-4.5 text-teal-700 dark:text-teal-400" />
            <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
              Online Players
            </h2>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold font-mono bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-500/30">
            {state.online} / {state.max}
          </span>
        </div>

        {state.players.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#111614] p-4 text-center text-xs text-[#7a847e] dark:text-[#7f8f88]">
            {isOffline
              ? 'Server is currently offline — start it from Console or inspect offline players below.'
              : 'No players currently connected.'}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {state.players.map((player) => {
              const isBedrock = player.startsWith('.');
              return (
                <div
                  key={player}
                  className="inline-flex items-center rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setTarget(player);
                      setWlMode(isBedrock ? 'bedrock' : 'java');
                    }}
                    className={`min-h-[38px] inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold font-mono transition-colors ${
                      trimmed === player
                        ? 'bg-teal-50 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300'
                        : 'text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29]'
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span>{player}</span>
                    {isBedrock && (
                      <span className="text-[10px] font-sans uppercase px-1.5 py-0.5 rounded bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                        Bedrock
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectPlayer({ name: player, sync: true })}
                    title={`Sync & inspect live inventory for ${player}`}
                    className="min-h-[38px] px-2.5 border-l border-[#d6dad2] dark:border-[#2a3530] text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-500/15 transition-colors flex items-center gap-1 text-[11px] font-semibold"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Inspect</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Moderation & Whitelist Form */}
      <section className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Shield className="h-4.5 w-4.5 text-teal-700 dark:text-teal-400" />
            <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
              Quick Actions &amp; Whitelist
            </h2>
          </div>

          <div className="inline-flex rounded-xl bg-[#f4f5f2] dark:bg-[#111614] p-1 border border-[#e2e5df] dark:border-[#232c28]">
            <button
              type="button"
              onClick={() => setWlMode('java')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                wlMode === 'java'
                  ? 'bg-white dark:bg-[#1b2320] text-[#141816] dark:text-[#eef2f0] shadow-xs'
                  : 'text-[#525c57] dark:text-[#94a39c]'
              }`}
            >
              Java (whitelist)
            </button>
            <button
              type="button"
              onClick={() => setWlMode('bedrock')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                wlMode === 'bedrock'
                  ? 'bg-white dark:bg-[#1b2320] text-[#141816] dark:text-[#eef2f0] shadow-xs'
                  : 'text-[#525c57] dark:text-[#94a39c]'
              }`}
            >
              Bedrock (fwhitelist)
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder={
              wlMode === 'bedrock'
                ? 'Bedrock gamertag (e.g. .Nav_desu)'
                : 'Java player name (e.g. Luth)'
            }
            aria-label="Target player name"
            className="flex-1 min-h-[44px] rounded-xl bg-[#f9faf8] dark:bg-[#111614] border border-[#d6dad2] dark:border-[#2a3530] px-3.5 py-2.5 text-sm font-mono text-[#141816] dark:text-[#eef2f0] focus:outline-none focus:ring-2 focus:ring-teal-500/35 focus:border-teal-600"
          />
          {trimmed && (
            <button
              type="button"
              onClick={() => onInspectPlayer({ name: trimmed, sync: !isOffline })}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-200 dark:border-teal-500/30 bg-teal-50 dark:bg-teal-500/15 px-3.5 py-2 text-xs font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Inspect</span>
            </button>
          )}
          <button
            type="button"
            disabled={busy || isOffline}
            onClick={() => runCmd('list')}
            className="min-h-[44px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-4 py-2 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29] disabled:opacity-45"
          >
            /list
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
          <button
            type="button"
            disabled={!trimmed || busy || isOffline}
            onClick={() => handleWhitelist('add')}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 disabled:opacity-40"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>+ WL</span>
          </button>

          <button
            type="button"
            disabled={!trimmed || busy || isOffline}
            onClick={() => handleWhitelist('remove')}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-3 py-2 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] disabled:opacity-40"
          >
            <UserMinus className="h-3.5 w-3.5" />
            <span>- WL</span>
          </button>

          <button
            type="button"
            disabled={!trimmed || busy || isOffline}
            onClick={() => runCmd(`op ${trimmed}`)}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-200 dark:border-teal-500/30 bg-teal-50 dark:bg-teal-500/15 px-3 py-2 text-xs font-semibold text-teal-800 dark:text-teal-300 disabled:opacity-40"
          >
            <span>OP</span>
          </button>

          <button
            type="button"
            disabled={!trimmed || busy || isOffline}
            onClick={() => runCmd(`deop ${trimmed}`)}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-3 py-2 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] disabled:opacity-40"
          >
            <span>De-OP</span>
          </button>

          <button
            type="button"
            disabled={!trimmed || busy || isOffline}
            onClick={() => setConfirmAction({ kind: 'kick', target: trimmed })}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300 disabled:opacity-40"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Kick</span>
          </button>

          <button
            type="button"
            disabled={!trimmed || busy || isOffline}
            onClick={() => setConfirmAction({ kind: 'ban', target: trimmed })}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 disabled:opacity-40"
          >
            <Ban className="h-3.5 w-3.5" />
            <span>Ban</span>
          </button>
        </div>
      </section>

      {/* Player Directory, Stats Leaderboard & Real Server Lists */}
      <section className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ListChecks className="h-4.5 w-4.5 text-teal-700 dark:text-teal-400" />
            <div>
              <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
                Player Directory &amp; Server Lists
              </h2>
              <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
                Inspect offline/online inventories, stats, advancements, whitelist, ops, and bans.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {overview && (
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                  overview.whitelist_enabled
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                    : 'bg-[#f4f5f2] text-[#525c57] border-[#d6dad2] dark:bg-[#1b2320] dark:text-[#94a39c] dark:border-[#2a3530]'
                }`}
              >
                Whitelist: {overview.whitelist_enabled ? 'Enforced' : 'Off'}
              </span>
            )}
            <button
              type="button"
              onClick={onRefreshOverview}
              disabled={loadingOverview}
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-3 py-1.5 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Sub-tabs + Search */}
        <div className="p-4 sm:px-5 pb-3 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-[#f4f5f2] dark:bg-[#111614] p-1 border border-[#e2e5df] dark:border-[#232c28]">
            {(
              [
                { id: 'known', label: `All Players (${overview?.known.length ?? 0})` },
                { id: 'whitelist', label: `Whitelist (${overview?.whitelist.length ?? 0})` },
                { id: 'ops', label: `Operators (${overview?.ops.length ?? 0})` },
                { id: 'banned', label: `Banned (${overview?.banned.length ?? 0})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDirTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  dirTab === tab.id
                    ? 'bg-white dark:bg-[#1b2320] text-teal-700 dark:text-teal-300 shadow-xs'
                    : 'text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-[#eef2f0]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative sm:w-64">
            <Search className="h-3.5 w-3.5 text-[#7a847e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter player or reason..."
              aria-label="Filter players"
              className="w-full min-h-[36px] rounded-xl bg-[#f9faf8] dark:bg-[#111614] border border-[#d6dad2] dark:border-[#2a3530] pl-8 pr-3 py-1.5 text-xs text-[#141816] dark:text-[#eef2f0] focus:outline-none focus:ring-2 focus:ring-teal-500/35"
            />
          </div>
        </div>

        {/* Directory Body */}
        <div className="p-4 sm:p-5">
          {!overview && loadingOverview ? (
            <div className="py-8 text-center text-xs text-[#7a847e]">
              Loading server player lists from Colab...
            </div>
          ) : dirTab === 'known' ? (
            filteredKnown.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#7a847e]">
                No recorded players match your filter yet.
              </div>
            ) : (
              <div className="space-y-2">
                {filteredKnown.map((player) => (
                  <div
                    key={player.uuid}
                    className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            player.online ? 'bg-emerald-500' : 'bg-[#94a39c]'
                          }`}
                        />
                        <span className="text-sm font-bold font-mono text-[#141816] dark:text-[#eef2f0] truncate">
                          {player.name}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                            player.bedrock
                              ? 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30'
                              : 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30'
                          }`}
                        >
                          {player.bedrock ? 'Bedrock' : 'Java'}
                        </span>
                        {player.op_level ? (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                            OP L{player.op_level}
                          </span>
                        ) : null}
                        {player.whitelisted && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                            WL
                          </span>
                        )}
                        {player.banned && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300">
                            Banned
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-[#525c57] dark:text-[#94a39c]">
                        <span>Playtime: {formatPlaytime(player.playtime_sec)}</span>
                        <span>Kills: {player.mob_kills}</span>
                        <span>Deaths: {player.deaths}</span>
                        <span>Mined: {player.blocks_mined.toLocaleString()}</span>
                        {player.last_seen && <span>Seen: {player.last_seen}</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onInspectPlayer({
                            uuid: player.uuid,
                            name: player.name,
                            sync: player.online && !isOffline,
                          })
                        }
                        className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-teal-200 dark:border-teal-500/30 bg-teal-50 dark:bg-teal-500/15 px-3 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25 transition-colors"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>{player.online ? 'Inspect Live' : 'Inspect Offline'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : dirTab === 'whitelist' ? (
            filteredWhitelist.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#7a847e]">
                Whitelist is empty (or no matching entries in <code>whitelist.json</code>).
              </div>
            ) : (
              <div className="space-y-2">
                {filteredWhitelist.map((entry) => (
                  <div
                    key={`${entry.uuid}-${entry.name}`}
                    className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold font-mono text-[#141816] dark:text-[#eef2f0]">
                          {entry.name}
                        </span>
                        {entry.name.startsWith('.') && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                            Bedrock
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-[#7a847e] truncate">{entry.uuid}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onInspectPlayer({ uuid: entry.uuid, name: entry.name })}
                        className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-2.5 py-1 text-xs font-semibold text-[#141816] dark:text-[#eef2f0]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Inspect</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy || isOffline}
                        onClick={() =>
                          runCmd(
                            `${entry.name.startsWith('.') ? 'fwhitelist' : 'whitelist'} remove ${entry.name}`,
                          )
                        }
                        className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:text-rose-300 disabled:opacity-40"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : dirTab === 'ops' ? (
            filteredOps.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#7a847e]">
                No server operators recorded in <code>ops.json</code>.
              </div>
            ) : (
              <div className="space-y-2">
                {filteredOps.map((entry) => (
                  <div
                    key={`${entry.uuid}-${entry.name}`}
                    className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold font-mono text-[#141816] dark:text-[#eef2f0]">
                          {entry.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                          Level {entry.level}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-[#7a847e] truncate">{entry.uuid}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onInspectPlayer({ uuid: entry.uuid, name: entry.name })}
                        className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-2.5 py-1 text-xs font-semibold text-[#141816] dark:text-[#eef2f0]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Inspect</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy || isOffline}
                        onClick={() => runCmd(`deop ${entry.name}`)}
                        className="min-h-[34px] rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300 disabled:opacity-40"
                      >
                        De-OP
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : filteredBanned.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#7a847e]">
              No banned players recorded in <code>banned-players.json</code>.
            </div>
          ) : (
            <div className="space-y-2">
              {filteredBanned.map((entry) => (
                <div
                  key={`${entry.uuid}-${entry.name}`}
                  className="rounded-xl border border-rose-200/70 dark:border-rose-500/25 bg-rose-50/40 dark:bg-rose-500/5 p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold font-mono text-[#141816] dark:text-[#eef2f0]">
                      {entry.name}
                    </div>
                    <div className="text-xs text-rose-700 dark:text-rose-300">
                      Reason: {entry.reason} · Expires: {entry.expires}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectPlayer({ uuid: entry.uuid, name: entry.name })}
                      className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-2.5 py-1 text-xs font-semibold text-[#141816] dark:text-[#eef2f0]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Inspect</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy || isOffline}
                      onClick={() => runCmd(`pardon ${entry.name}`)}
                      className="min-h-[34px] rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300 disabled:opacity-40"
                    >
                      Unban (Pardon)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <PlayerInspectorModal
        open={inspectorOpen}
        loading={inspectorLoading}
        error={inspectorError}
        detail={inspectorDetail}
        serverOnline={!isOffline}
        onClose={onCloseInspector}
        onRefresh={(syncLive) => {
          if (inspectorDetail) {
            onInspectPlayer({
              uuid: inspectorDetail.uuid,
              name: inspectorDetail.name,
              sync: syncLive,
            });
          }
        }}
        onAction={onAction}
      />

      <ConfirmModal
        open={confirmAction !== null}
        title={
          confirmAction?.kind === 'ban'
            ? `Ban ${confirmAction.target}?`
            : `Kick ${confirmAction?.target ?? 'player'}?`
        }
        description={
          confirmAction?.kind === 'ban'
            ? `This permanently bans ${confirmAction.target} from the server until pardoned.`
            : `This immediately disconnects ${confirmAction?.target ?? 'the player'} from the server.`
        }
        confirmLabel={confirmAction?.kind === 'ban' ? 'Ban Player' : 'Kick Player'}
        tone={confirmAction?.kind === 'ban' ? 'danger' : 'warning'}
        busy={busy}
        onCancel={() => setConfirmAction(null)}
        onConfirm={async () => {
          if (!confirmAction) return;
          const cmd = `${confirmAction.kind} ${confirmAction.target}`;
          setConfirmAction(null);
          await runCmd(cmd);
        }}
      />
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Backpack,
  Ban,
  Eye,
  History,
  ListChecks,
  RefreshCw,
  Shield,
  ShieldAlert,
  Trophy,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import type {
  ActionName,
  LedgerResponse,
  PlayerDetailResponse,
  PlayersOverviewResponse,
  ServerState,
} from '../types/server';
import { formatPlaytime, getPlayerHeadUrl } from '../utils/playerFormat';
import type { MapFocusTarget } from '../utils/ledgerTools';
import { formatIstDateTime } from '../utils/istTime';
import { loadFavorites, saveFavorites, toggleFavoriteId } from '../utils/motionPhysics';
import { ConfirmModal } from './ConfirmModal';
import { LedgerAuditSection } from './LedgerAuditSection';
import {
  ExpandableSearchInput,
  LiquidHeartButton,
  SkeletonHandoff,
  SkeletonRows,
} from './MotionPrimitives';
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
  ledger?: LedgerResponse | null;
  loadingLedger?: boolean;
  onQueryLedger?: (player: string, action: string, playersOnly: boolean) => void;
  onFocusMapCoords?: (target: Omit<MapFocusTarget, 'nonce'>) => void;
  currentUserIgn?: string;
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
  inspectorLoading,
  inspectorError,
  inspectorDetail,
  onCloseInspector,
  onAction,
  ledger = null,
  loadingLedger = false,
  onQueryLedger,
  onFocusMapCoords,
  currentUserIgn,
}) => {
  const [section, setSection] = useState<'roster' | 'audit'>('roster');
  const [target, setTarget] = useState('');
  const [inspectInput, setInspectInput] = useState('');
  const [wlMode, setWlMode] = useState<'java' | 'bedrock'>('java');
  const [confirmAction, setConfirmAction] = useState<PendingModConfirm | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirTab, setDirTab] = useState<DirectoryTab>('known');
  const [search, setSearch] = useState('');
  const [favPlayers, setFavPlayers] = useState<string[]>(() => loadFavorites().players);
  const inspectorCardRef = useRef<HTMLElement | null>(null);
  const autoPickedRef = useRef(false);

  const toggleFavPlayer = (name: string) => {
    setFavPlayers((prev) => {
      const next = toggleFavoriteId(prev, name);
      const all = loadFavorites();
      saveFavorites({ ...all, players: next });
      return next;
    });
  };

  const trimmed = target.trim();
  const isOffline = state.status === 'OFFLINE';
  const isViewer = state.role === 'viewer';

  const inspectAndFocus = (player: { uuid?: string; name?: string; sync?: boolean }) => {
    onInspectPlayer(player);
    inspectorCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  useEffect(() => {
    if (autoPickedRef.current || inspectorDetail || inspectorLoading || inspectorError) return;
    const firstKnown = overview?.known?.[0];
    if (firstKnown) {
      autoPickedRef.current = true;
      onInspectPlayer({
        uuid: firstKnown.uuid,
        name: firstKnown.name,
        sync: firstKnown.online && !isOffline,
      });
      return;
    }
    const firstOnline = state.players[0];
    if (firstOnline) {
      autoPickedRef.current = true;
      onInspectPlayer({ name: firstOnline, sync: !isOffline });
    }
  }, [overview?.known, state.players, inspectorDetail, inspectorLoading, inspectorError, isOffline, onInspectPlayer]);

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
    if (wlMode === 'bedrock') {
      const noDot = trimmed.replace(/^\.+/, '');
      if (!noDot) return;
      const arg = /\s/.test(noDot) ? `"${noDot}"` : noDot;
      await runCmd(`fwhitelist ${op} ${arg}`);
      return;
    }
    await runCmd(`whitelist ${op} ${trimmed}`);
  };

  const formatModTarget = () => {
    if (!trimmed) return '';
    return wlMode === 'bedrock' && !trimmed.startsWith('.') ? `.${trimmed}` : trimmed;
  };

  const mergedKnown = useMemo(() => {
    const liveSet = new Set(state.players.map((n) => n.toLowerCase()));
    return (overview?.known ?? [])
      .filter((p) => p.name.toLowerCase() !== 'playitprobe')
      .map((p) => ({
        ...p,
        online: p.online || liveSet.has(p.name.toLowerCase()),
      }))
      .sort(
        (a, b) =>
          Number(favPlayers.includes(b.name)) - Number(favPlayers.includes(a.name)) ||
          Number(b.online) - Number(a.online) ||
          b.playtime_sec - a.playtime_sec,
      );
  }, [overview?.known, state.players, favPlayers]);

  const normalizedMyIgn = currentUserIgn?.trim().toLowerCase() ?? '';
  const isMyName = (name: string) => {
    if (!normalizedMyIgn) return false;
    const lower = name.toLowerCase();
    return lower === normalizedMyIgn || lower === `.${normalizedMyIgn}` || `.${lower}` === normalizedMyIgn;
  };

  const myPlayer = useMemo(() => {
    if (!normalizedMyIgn) return null;
    return mergedKnown.find((p) => isMyName(p.name)) ?? null;
  }, [mergedKnown, normalizedMyIgn]);

  const topPlayers = useMemo(() => {
    return [...mergedKnown]
      .sort((a, b) => b.playtime_sec - a.playtime_sec || Number(b.online) - Number(a.online))
      .slice(0, 5);
  }, [mergedKnown]);

  const filteredKnown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return mergedKnown;
    return mergedKnown.filter((p) => p.name.toLowerCase().includes(q) || p.uuid.toLowerCase().includes(q));
  }, [mergedKnown, search]);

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
      {!isViewer && (
        <div className="rounded-xl bg-[#e9ece7] dark:bg-[#0f1412] border border-[#dfe3dc] dark:border-[#212b27] p-1">
          <div role="tablist" aria-label="Player sections" className="relative grid grid-cols-2 gap-1">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-[calc(50%-2px)] rounded-lg bg-white dark:bg-[#19221f] shadow-xs border border-[#d6dad2]/80 dark:border-[#2b3833] transition-transform duration-300 mc-spring-transition"
              style={{
                transform: section === 'audit' ? 'translate3d(calc(100% + 4px), 0, 0)' : 'translate3d(0, 0, 0)',
              }}
            />
            <button
              type="button"
              role="tab"
              aria-selected={section === 'roster'}
              onClick={() => setSection('roster')}
              className={`relative z-10 min-h-[38px] flex items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-xs sm:text-[13px] font-semibold transition-colors ${
                section === 'roster'
                  ? 'text-[#141816] dark:text-white'
                  : 'text-[#525c57] dark:text-[#8ea198] hover:text-[#141816] dark:hover:text-[#eef2f0]'
              }`}
            >
              <Users
                className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                  section === 'roster' ? 'text-teal-700 dark:text-teal-400' : 'opacity-75'
                }`}
              />
              <span>Roster &amp; Access</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={section === 'audit'}
              onClick={() => {
                setSection('audit');
                if (!ledger && onQueryLedger) {
                  onQueryLedger('', 'all', false);
                }
              }}
              className={`relative z-10 min-h-[38px] flex items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-xs sm:text-[13px] font-semibold transition-colors ${
                section === 'audit'
                  ? 'text-[#141816] dark:text-white'
                  : 'text-[#525c57] dark:text-[#8ea198] hover:text-[#141816] dark:hover:text-[#eef2f0]'
              }`}
            >
              <History
                className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                  section === 'audit' ? 'text-teal-700 dark:text-teal-400' : 'opacity-75'
                }`}
              />
              <span>Grief Audit</span>
            </button>
          </div>
        </div>
      )}

      {!isViewer && section === 'audit' ? (
        <div key="audit-section" className="mc-anim-fade-up">
          <LedgerAuditSection
            ledger={ledger}
            loading={loadingLedger}
            serverOnline={!isOffline}
            isViewer={isViewer}
            onQuery={(pl, act, po) => onQueryLedger?.(pl, act, po)}
            onAction={onAction}
            onFocusMapCoords={onFocusMapCoords}
          />
        </div>
      ) : (
        <div key="roster-section" className="space-y-4 mc-anim-fade-up">
      {isViewer && (
        <div className="rounded-xl border border-teal-200/80 dark:border-teal-500/25 bg-teal-50/70 dark:bg-teal-500/10 px-3.5 py-2.5 flex items-center gap-2 text-xs text-teal-900 dark:text-teal-200">
          <Eye className="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" />
          <span>Read-only friend view — Grief Audit &amp; moderation controls are hidden.</span>
        </div>
      )}

      {/* Online Players Card */}
          <section className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Users className="h-4.5 w-4.5 text-teal-700 dark:text-teal-400" />
            <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
              Online Players
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {myPlayer && (
              <button
                type="button"
                onClick={() =>
                  inspectAndFocus({
                    uuid: myPlayer.uuid,
                    name: myPlayer.name,
                    sync: myPlayer.online && !isOffline,
                  })
                }
                className="min-h-[30px] inline-flex items-center gap-1.5 rounded-full border border-teal-300 dark:border-teal-500/40 bg-teal-50 dark:bg-teal-500/15 px-3 py-1 text-[11px] font-bold text-teal-800 dark:text-teal-200 hover:bg-teal-100 dark:hover:bg-teal-500/25 transition-colors"
              >
                <Eye className="h-3 w-3" />
                <span>My Profile</span>
              </button>
            )}
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold font-mono bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-500/30">
              {state.online} / {state.max}
            </span>
          </div>
        </div>

        {state.players.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#111614] p-4 text-center text-xs text-[#7a847e] dark:text-[#7f8f88]">
            {isOffline
              ? 'Server is currently offline — start it from Console or inspect offline players below.'
              : 'No players currently connected.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2">
            {state.players.map((player) => {
              const isBedrock = player.startsWith('.');
              const head = getPlayerHeadUrl(player, isBedrock);
              return (
                <div
                  key={player}
                  className={`flex items-center justify-between sm:inline-flex rounded-xl border overflow-hidden transition-colors ${
                    trimmed === player
                      ? 'border-teal-500/50 bg-teal-50 dark:bg-teal-500/15'
                      : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setTarget(player);
                      setWlMode(isBedrock ? 'bedrock' : 'java');
                    }}
                    className="flex-1 min-w-0 min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-2.5 px-3 py-1.5 text-xs sm:text-[13px] font-semibold font-mono text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29] transition-colors text-left"
                  >
                    <span className="relative shrink-0">
                      {head ? (
                        <img
                          src={head}
                          alt={player}
                          style={{ imageRendering: 'pixelated' }}
                          className="h-7 w-7 rounded-lg object-cover border border-black/10 dark:border-white/15"
                        />
                      ) : (
                        <span className="h-7 w-7 rounded-lg bg-teal-600/20 text-teal-800 dark:text-teal-200 flex items-center justify-center text-[11px] font-bold">
                          {player.replace(/^\./, '').slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-[#f4f5f2] dark:border-[#1b2320]" />
                    </span>
                    <span className="truncate">{player}</span>
                    {isBedrock && (
                      <span className="shrink-0 text-[10px] font-sans uppercase px-1.5 py-0.5 rounded bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                        Bedrock
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => inspectAndFocus({ name: player, sync: true })}
                    title={`Sync & inspect live inventory for ${player}`}
                    className="shrink-0 min-h-[44px] sm:min-h-[40px] px-3 border-l border-[#d6dad2] dark:border-[#2a3530] text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-500/15 transition-colors flex items-center gap-1.5 text-xs font-bold"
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

      {/* Top Playtime Leaderboard */}
      {topPlayers.length > 0 && (
        <section
          aria-label="Top playtime leaderboard"
          className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Trophy className="h-4.5 w-4.5 text-amber-500 dark:text-amber-400" />
              <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
                Top Playtime Leaderboard
              </h2>
            </div>
            <span className="text-[11px] font-medium text-[#7a847e] dark:text-[#7f8f88]">
              Tap a player to inspect gear &amp; stats
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {topPlayers.map((kp, idx) => {
              const isSelf = isMyName(kp.name);
              const rankTone =
                idx === 0
                  ? 'border-amber-300/80 dark:border-amber-500/40 bg-amber-50/70 dark:bg-amber-500/10'
                  : idx === 1
                    ? 'border-slate-300/80 dark:border-slate-500/35 bg-slate-50/70 dark:bg-slate-500/10'
                    : idx === 2
                      ? 'border-orange-200/80 dark:border-orange-500/30 bg-orange-50/60 dark:bg-orange-500/10'
                      : 'border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614]';
              return (
                <button
                  key={kp.uuid}
                  type="button"
                  onClick={() =>
                    inspectAndFocus({
                      uuid: kp.uuid,
                      name: kp.name,
                      sync: kp.online && !isOffline,
                    })
                  }
                  className={`text-left rounded-xl border p-3 transition-all hover:border-teal-500/60 ${rankTone} ${
                    isSelf ? 'ring-1 ring-teal-500/50' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[11px] font-mono font-bold text-[#525c57] dark:text-[#94a39c]">
                      #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      {isSelf && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-teal-600 text-white dark:bg-teal-500 dark:text-[#080c0b]">
                          You
                        </span>
                      )}
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                          kp.bedrock
                            ? 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30'
                            : 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30'
                        }`}
                      >
                        {kp.bedrock ? 'Bedrock' : 'Java'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        kp.online ? 'bg-emerald-500' : 'bg-[#94a39c]'
                      }`}
                    />
                    <span className="text-xs font-bold font-mono text-[#141816] dark:text-[#eef2f0] truncate">
                      {kp.name}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] font-mono font-semibold text-teal-700 dark:text-teal-300">
                    {formatPlaytime(kp.playtime_sec)}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Inline Player Inventory, Gear & Stats Inspector (Always Visible) */}
      <section
        ref={inspectorCardRef}
        id="player-inventory-inspector"
        className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] overflow-hidden"
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#f9faf8] dark:bg-[#111614]">
          <div className="flex items-center gap-2">
            <Backpack className="h-4.5 w-4.5 text-teal-700 dark:text-teal-400" />
            <div>
              <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
                Player Inventory &amp; Ender Chest Viewer
              </h2>
              <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
                Inspect any Java or Bedrock player&apos;s armor, 9×4 inventory, Ender Chest &amp; stats (online or offline).
              </p>
            </div>
          </div>

          <form
            className="flex items-center gap-2 sm:w-80"
            onSubmit={(e) => {
              e.preventDefault();
              const q = inspectInput.trim();
              if (q) inspectAndFocus({ name: q, sync: !isOffline });
            }}
          >
            <input
              type="text"
              value={inspectInput}
              onChange={(e) => setInspectInput(e.target.value)}
              placeholder="Inspect player name..."
              aria-label="Inspect player inventory by name"
              className="flex-1 min-h-[38px] rounded-xl bg-white dark:bg-[#151b19] border border-[#d6dad2] dark:border-[#2a3530] px-3 py-1.5 text-xs font-mono text-[#141816] dark:text-[#eef2f0] focus:outline-none focus:ring-2 focus:ring-teal-500/35"
            />
            <button
              type="submit"
              disabled={!inspectInput.trim() || inspectorLoading}
              className="mc-btn-sheen min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-45 whitespace-nowrap"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>View</span>
            </button>
          </form>
        </div>

        {mergedKnown.length > 0 && (
          <div className="px-4 sm:px-5 py-2.5 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center gap-1.5 bg-[#fafaf8] dark:bg-[#121816]">
            <span className="text-[11px] font-semibold text-[#7a847e] mr-1">Switch:</span>
            {mergedKnown.slice(0, 10).map((kp) => {
              const active = inspectorDetail?.uuid.toLowerCase() === kp.uuid.toLowerCase();
              return (
                <button
                  key={kp.uuid}
                  type="button"
                  onClick={() =>
                    inspectAndFocus({
                      uuid: kp.uuid,
                      name: kp.name,
                      sync: kp.online && !isOffline,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-mono font-semibold border transition-colors ${
                    active
                      ? 'bg-teal-600 text-white border-teal-700 dark:bg-teal-500 dark:text-[#0b0e0d]'
                      : 'bg-white dark:bg-[#151b19] text-[#141816] dark:text-[#eef2f0] border-[#d6dad2] dark:border-[#2a3530] hover:border-teal-500/60'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      kp.online ? 'bg-emerald-400' : 'bg-[#94a39c]'
                    }`}
                  />
                  <span>{kp.name}</span>
                </button>
              );
            })}
          </div>
        )}

        <PlayerInspectorModal
          inline
          open
          loading={inspectorLoading}
          error={inspectorError}
          detail={inspectorDetail}
          serverOnline={!isOffline}
          isViewer={isViewer}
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
      </section>

      {/* Moderation & Whitelist Form */}
      <section
        aria-hidden={isViewer}
        className={`${
          isViewer ? 'hidden' : ''
        } rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-4 sm:p-5 space-y-4`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Shield className="h-4.5 w-4.5 text-teal-700 dark:text-teal-400" />
            <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
              Quick Actions &amp; Whitelist
            </h2>
          </div>

          <div className="relative inline-grid grid-cols-2 rounded-xl bg-[#f4f5f2] dark:bg-[#111614] p-1 border border-[#e2e5df] dark:border-[#232c28]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg bg-white dark:bg-[#1b2320] shadow-xs transition-transform duration-250 mc-spring-transition"
              style={{
                transform: wlMode === 'bedrock' ? 'translate3d(100%, 0, 0)' : 'translate3d(0, 0, 0)',
              }}
            />
            <button
              type="button"
              onClick={() => setWlMode('java')}
              className={`relative z-10 px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                wlMode === 'java'
                  ? 'text-[#141816] dark:text-[#eef2f0]'
                  : 'text-[#525c57] dark:text-[#94a39c]'
              }`}
            >
              Java (whitelist)
            </button>
            <button
              type="button"
              onClick={() => setWlMode('bedrock')}
              className={`relative z-10 px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                wlMode === 'bedrock'
                  ? 'text-[#141816] dark:text-[#eef2f0]'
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
                ? 'Bedrock gamertag (e.g. Nav_desu or .Nav_desu)'
                : 'Java player name (e.g. Luth)'
            }
            aria-label="Target player name"
            className="flex-1 min-h-[44px] rounded-xl bg-[#f9faf8] dark:bg-[#111614] border border-[#d6dad2] dark:border-[#2a3530] px-3.5 py-2.5 text-sm font-mono text-[#141816] dark:text-[#eef2f0] focus:outline-none focus:ring-2 focus:ring-teal-500/35 focus:border-teal-600"
          />
          {trimmed && (
            <button
              type="button"
              onClick={() => inspectAndFocus({ name: trimmed, sync: !isOffline })}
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
            onClick={() => runCmd(`op ${formatModTarget()}`)}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-200 dark:border-teal-500/30 bg-teal-50 dark:bg-teal-500/15 px-3 py-2 text-xs font-semibold text-teal-800 dark:text-teal-300 disabled:opacity-40"
          >
            <span>OP</span>
          </button>

          <button
            type="button"
            disabled={!trimmed || busy || isOffline}
            onClick={() => runCmd(`deop ${formatModTarget()}`)}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-3 py-2 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] disabled:opacity-40"
          >
            <span>De-OP</span>
          </button>

          <button
            type="button"
            disabled={!trimmed || busy || isOffline}
            onClick={() => setConfirmAction({ kind: 'kick', target: formatModTarget() })}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300 disabled:opacity-40"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Kick</span>
          </button>

          <button
            type="button"
            disabled={!trimmed || busy || isOffline}
            onClick={() => setConfirmAction({ kind: 'ban', target: formatModTarget() })}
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
          {(() => {
            const tabs = [
              { id: 'known', label: `All Players (${overview?.known.length ?? 0})` },
              { id: 'whitelist', label: `Whitelist (${overview?.whitelist.length ?? 0})` },
              { id: 'ops', label: `Operators (${overview?.ops.length ?? 0})` },
              { id: 'banned', label: `Banned (${overview?.banned.length ?? 0})` },
            ] as const;
            const activeDirIdx = Math.max(0, tabs.findIndex((t) => t.id === dirTab));
            return (
              <div className="relative grid grid-cols-2 sm:grid-cols-4 items-center rounded-xl bg-[#f4f5f2] dark:bg-[#111614] p-1 border border-[#e2e5df] dark:border-[#232c28]">
                <span
                  aria-hidden="true"
                  className="hidden sm:block pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/4)] rounded-lg bg-white dark:bg-[#1b2320] shadow-xs transition-transform duration-250 mc-spring-snappy"
                  style={{ transform: `translate3d(${activeDirIdx * 100}%, 0, 0)` }}
                />
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDirTab(tab.id)}
                    className={`relative z-10 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      dirTab === tab.id
                        ? 'bg-white dark:bg-[#1b2320] sm:bg-transparent sm:dark:bg-transparent text-teal-700 dark:text-teal-300 shadow-xs sm:shadow-none'
                        : 'text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-[#eef2f0]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            );
          })()}

          <ExpandableSearchInput
            value={search}
            onChange={setSearch}
            placeholder="Filter player or reason..."
            ariaLabel="Filter players"
            collapsedWidthClass="w-full sm:w-52"
            expandedWidthClass="w-full sm:w-72"
            inputClassName="min-h-[36px] py-1.5 text-xs bg-[#f9faf8] dark:bg-[#111614]"
          />
        </div>

        {/* Directory Body */}
        <div key={dirTab} className="mc-anim-fade-up p-4 sm:p-5">
          <SkeletonHandoff
            loading={!overview && loadingOverview}
            skeleton={<SkeletonRows count={4} heightClass="h-16" />}
          >
            {dirTab === 'known' ? (
              filteredKnown.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#7a847e]">
                  No recorded players match your filter yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredKnown.map((player) => (
                    <div
                      key={player.uuid}
                      className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        favPlayers.includes(player.name)
                          ? 'border-rose-200/80 dark:border-rose-500/30 bg-[#fffafb] dark:bg-[#141817]'
                          : 'border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614]'
                      }`}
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
                        {isMyName(player.name) && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-teal-600 text-white dark:bg-teal-500 dark:text-[#080c0b]">
                            You
                          </span>
                        )}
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
                        {player.last_seen && (
                          <span>
                            Seen: {formatIstDateTime(player.last_seen, { includeSeconds: false })}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <LiquidHeartButton
                        active={favPlayers.includes(player.name)}
                        onToggle={() => toggleFavPlayer(player.name)}
                        label={player.name}
                        size="md"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          inspectAndFocus({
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
                        onClick={() => inspectAndFocus({ uuid: entry.uuid, name: entry.name, sync: !isOffline })}
                        className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-2.5 py-1 text-xs font-semibold text-[#141816] dark:text-[#eef2f0]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Inspect</span>
                      </button>
                      {!isViewer && (
                        <button
                          type="button"
                          disabled={busy || isOffline}
                          onClick={() => {
                            if (entry.name.startsWith('.')) {
                              const noDot = entry.name.replace(/^\.+/, '');
                              runCmd(`fwhitelist remove ${/\s/.test(noDot) ? `"${noDot}"` : noDot}`);
                            } else {
                              runCmd(`whitelist remove ${entry.name}`);
                            }
                          }}
                          className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:text-rose-300 disabled:opacity-40"
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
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
                        onClick={() => inspectAndFocus({ uuid: entry.uuid, name: entry.name, sync: !isOffline })}
                        className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-2.5 py-1 text-xs font-semibold text-[#141816] dark:text-[#eef2f0]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Inspect</span>
                      </button>
                      {!isViewer && (
                        <button
                          type="button"
                          disabled={busy || isOffline}
                          onClick={() => runCmd(`deop ${entry.name}`)}
                          className="min-h-[34px] rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300 disabled:opacity-40"
                        >
                          De-OP
                        </button>
                      )}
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
                      Reason: {entry.reason} · Expires:{' '}
                      {formatIstDateTime(entry.expires, { includeSeconds: false })}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => inspectAndFocus({ uuid: entry.uuid, name: entry.name, sync: !isOffline })}
                      className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-2.5 py-1 text-xs font-semibold text-[#141816] dark:text-[#eef2f0]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Inspect</span>
                    </button>
                    {!isViewer && (
                      <button
                        type="button"
                        disabled={busy || isOffline}
                        onClick={() => runCmd(`pardon ${entry.name}`)}
                        className="min-h-[34px] rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300 disabled:opacity-40"
                      >
                        Unban (Pardon)
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          </SkeletonHandoff>
        </div>
      </section>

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
      )}
    </div>
  );
};

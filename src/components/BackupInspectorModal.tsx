import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArchiveRestore,
  Backpack,
  History,
  Loader2,
  Map as MapIcon,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import type {
  BackupInspectionBundle,
  ConnectionMode,
  PlayerDetailResponse,
  SnapshotInfo,
} from '../types/server';
import { fetchMapBlock } from '../utils/apiClient';
import { LEDGER_WINDOW_MINUTES } from '../utils/authValidation';
import { formatIstDateTime } from '../utils/istTime';
import { formatDimension } from '../utils/playerFormat';
import { PlayerInspectorModal } from './PlayerInspectorModal';
import { WorldMapTab } from './WorldMapTab';

interface BackupInspectorModalProps {
  open: boolean;
  snapshot: SnapshotInfo | null;
  bundle: BackupInspectionBundle | null;
  loading: boolean;
  error: string | null;
  mode: ConnectionMode;
  apiUrl: string;
  token: string;
  onClose: () => void;
  onLoadPlayerDetail: (snapshotName: string, player: { uuid?: string; name?: string }) => Promise<PlayerDetailResponse | null>;
}

type InspectorTab = 'inventories' | 'map' | 'ledger';

export const BackupInspectorModal: React.FC<BackupInspectorModalProps> = ({
  open,
  snapshot,
  bundle,
  loading,
  error,
  mode,
  apiUrl,
  token,
  onClose,
  onLoadPlayerDetail,
}) => {
  const [tab, setTab] = useState<InspectorTab>('inventories');
  const [selectedUuid, setSelectedUuid] = useState<string | null>(null);
  const [activeDetail, setActiveDetail] = useState<PlayerDetailResponse | null>(null);
  const [loadingPlayer, setLoadingPlayer] = useState(false);
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerAction, setLedgerAction] = useState('all');

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const onLoadPlayerDetailRef = useRef(onLoadPlayerDetail);
  onLoadPlayerDetailRef.current = onLoadPlayerDetail;
  const snapshotName = snapshot?.name ?? null;

  useEffect(() => {
    if (!open) return;
    setTab('inventories');
    setLedgerSearch('');
    setLedgerAction('all');
  }, [open, snapshotName]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open || !bundle || !snapshotName) return;
    const known = bundle.players.known ?? [];
    if (known.length === 0) {
      setSelectedUuid(null);
      setActiveDetail(null);
      return;
    }
    const targetPlayer =
      known.find((p) => p.uuid === selectedUuid) ?? known[0];
    if (targetPlayer.uuid !== selectedUuid) {
      setSelectedUuid(targetPlayer.uuid);
    }
    const cached = bundle.playerDetails[targetPlayer.uuid];
    if (cached) {
      setActiveDetail(cached);
    } else {
      setLoadingPlayer(true);
      void onLoadPlayerDetailRef
        .current(snapshotName, { uuid: targetPlayer.uuid, name: targetPlayer.name })
        .then((res) => setActiveDetail(res))
        .finally(() => setLoadingPlayer(false));
    }
    // Only re-sync selection when the modal opens or a different snapshot/bundle loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, bundle, snapshotName]);

  const handleSelectPlayer = async (uuid: string, name: string) => {
    setSelectedUuid(uuid);
    const cached = bundle?.playerDetails[uuid];
    if (cached) {
      setActiveDetail(cached);
      return;
    }
    if (!snapshot) return;
    setLoadingPlayer(true);
    try {
      const res = await onLoadPlayerDetail(snapshot.name, { uuid, name });
      setActiveDetail(res);
    } finally {
      setLoadingPlayer(false);
    }
  };

  const filteredEvents = useMemo(() => {
    const events = bundle?.ledger.events ?? [];
    const q = ledgerSearch.trim().toLowerCase();
    return events.filter((ev) => {
      if (ledgerAction !== 'all' && !ev.action.includes(ledgerAction)) return false;
      if (!q) return true;
      return (
        ev.player.toLowerCase().includes(q) ||
        ev.action.toLowerCase().includes(q) ||
        ev.object.toLowerCase().includes(q) ||
        ev.old_object.toLowerCase().includes(q)
      );
    });
  }, [bundle?.ledger.events, ledgerSearch, ledgerAction]);

  if (!open || !snapshot) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Inspect backup data for ${snapshot.name}`}
      className="fixed inset-0 z-[125] flex items-center justify-center p-2 sm:p-5 bg-black/65 backdrop-blur-sm"
    >
      <div className="w-full max-w-6xl h-[92vh] flex flex-col rounded-3xl border border-[#dfe4dc] dark:border-[#242e2a] bg-[#f4f5f2] dark:bg-[#0d1210] shadow-2xl overflow-hidden mc-anim-pop">
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 bg-white dark:bg-[#141a18] border-b border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-700/10 dark:bg-sky-400/15 border border-sky-700/20 dark:border-sky-400/25 text-sky-700 dark:text-sky-300">
              <ArchiveRestore className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold font-mono text-[#141816] dark:text-white truncate">
                  {snapshot.name}
                </h2>
                <span className="rounded-md bg-sky-50 dark:bg-sky-500/15 border border-sky-500/25 px-2 py-0.5 text-[10px] font-bold uppercase text-sky-800 dark:text-sky-300">
                  Archive Inspector
                </span>
              </div>
              <p className="text-[11px] font-mono text-[#525c57] dark:text-[#94a39c] truncate">
                {formatIstDateTime(snapshot.time, { includeSeconds: true })} · {snapshot.size_mb.toFixed(1)} MB · {LEDGER_WINDOW_MINUTES}-minute Ledger window
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close backup inspector"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="shrink-0 px-4 sm:px-6 py-2.5 bg-white dark:bg-[#141a18] border-b border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl bg-[#eef0eb] dark:bg-[#0b0e0d] p-1 border border-[#dfe4dc] dark:border-[#232c28]">
            {(
              [
                { id: 'inventories', label: 'Player Inventories', icon: Backpack },
                { id: 'map', label: 'Location Map', icon: MapIcon },
                { id: 'ledger', label: `Ledger Logs (${LEDGER_WINDOW_MINUTES}m)`, icon: History },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                    active
                      ? 'bg-white dark:bg-[#1b2320] text-teal-800 dark:text-teal-300 shadow-xs'
                      : 'text-[#525c57] dark:text-[#94a39c]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </div>

          {bundle && !bundle.perBackupSupported && (
            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
              {bundle.note || 'Older bridge version: showing latest backup snapshot data.'}
            </span>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-2 text-xs text-[#525c57] dark:text-[#94a39c]">
              <Loader2 className="h-6 w-6 animate-spin text-teal-700 dark:text-teal-400" />
              <span>Loading archive data for {snapshot.name}…</span>
            </div>
          ) : error ? (
            <div className="max-w-lg mx-auto my-12 rounded-2xl border border-rose-500/30 bg-rose-50 dark:bg-rose-500/12 p-5 flex items-start gap-3 text-sm text-rose-800 dark:text-rose-200">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold">Could not load this backup archive</div>
                <p className="text-xs opacity-90">{error}</p>
              </div>
            </div>
          ) : !bundle ? null : tab === 'inventories' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Player Selector */}
              <div className="lg:col-span-3 rounded-2xl border border-[#e2e5df] dark:border-[#232c28] bg-white dark:bg-[#151b19] p-3 space-y-1.5">
                <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
                  Players in Archive ({bundle.players.known.length})
                </div>
                {bundle.players.known.length === 0 ? (
                  <p className="px-2 py-4 text-xs text-[#7a847e]">
                    No player NBT records in this snapshot.
                  </p>
                ) : (
                  <div className="space-y-1 max-h-[60vh] overflow-y-auto pr-1">
                    {bundle.players.known.map((pl) => {
                      const active = selectedUuid === pl.uuid;
                      return (
                        <button
                          key={pl.uuid}
                          type="button"
                          onClick={() => void handleSelectPlayer(pl.uuid, pl.name)}
                          className={`w-full text-left rounded-xl px-3 py-2.5 flex items-center justify-between gap-2 text-xs transition-all ${
                            active
                              ? 'bg-teal-700/12 dark:bg-teal-500/18 text-teal-900 dark:text-teal-200 border border-teal-600/30 dark:border-teal-400/30 font-bold'
                              : 'border border-transparent hover:bg-[#f4f5f2] dark:hover:bg-[#1b2320] text-[#141816] dark:text-[#eef2f0] font-semibold'
                          }`}
                        >
                          <span className="font-mono truncate">{pl.name}</span>
                          {pl.bedrock && (
                            <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300 shrink-0">
                              PE
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Read-Only Player Inventory View */}
              <div className="lg:col-span-9 min-w-0">
                <PlayerInspectorModal
                  open
                  inline
                  isViewer
                  loading={loadingPlayer}
                  error={null}
                  detail={activeDetail}
                  serverOnline={false}
                  onClose={() => {}}
                  onRefresh={() => {}}
                  onAction={() => {}}
                />
              </div>
            </div>
          ) : tab === 'map' ? (
            <div className="space-y-3">
              {/* Quick Recorded Coordinates Strip */}
              <div className="flex flex-wrap items-center gap-2">
                {bundle.radar.players.map((pl) => (
                  <div
                    key={pl.uuid}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-white dark:bg-[#151b19] px-3 py-1.5 text-xs font-mono"
                  >
                    <MapPin className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                    <span className="font-bold">{pl.name}</span>
                    <span className="text-[#7a847e]">
                      ({Math.round(pl.x)}, {Math.round(pl.y)}, {Math.round(pl.z)}) · {formatDimension(pl.dimension)}
                    </span>
                  </div>
                ))}
              </div>

              <WorldMapTab
                radar={bundle.radar}
                ledger={bundle.ledger}
                loading={false}
                serverOnline={false}
                isViewer
                mode={mode}
                apiUrl={apiUrl}
                token={token}
                source="backup"
                backup={bundle.snapshot.name}
                onChangeSource={() => {}}
                onRefresh={() => {}}
                onInspectBlock={async ({ dim, x, y, z }) => {
                  if (mode === 'real' && apiUrl && apiUrl !== 'offline://cached') {
                    try {
                      return await fetchMapBlock(apiUrl, token, {
                        dim,
                        x,
                        y,
                        z,
                        source: 'backup',
                        backup: bundle.snapshot.name,
                      });
                    } catch {
                      // Fall back gracefully if older notebook ignores backup block queries
                    }
                  }
                  return {
                    found: false,
                    x,
                    y: null,
                    z,
                    block_id: 'minecraft:unknown',
                    block_name: 'Backup Coordinate',
                    biome: formatDimension(dim),
                    water_depth: 0,
                    color: '#2dd4bf',
                    chunk: [Math.floor(x / 16), Math.floor(z / 16)],
                    region: [Math.floor(x / 512), Math.floor(z / 512)],
                  };
                }}
                onSaveWaypoint={() => {}}
                onClearTrails={() => {}}
                onInspectPlayer={(pl) => {
                  const match = bundle.players.known.find(
                    (k) => k.uuid === pl.uuid || k.name === pl.name,
                  );
                  if (match) {
                    setTab('inventories');
                    void handleSelectPlayer(match.uuid, match.name);
                  }
                }}
                onAction={() => {}}
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-[#e2e5df] dark:border-[#232c28] bg-white dark:bg-[#151b19] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-[#141816] dark:text-white">
                    Recorded Actions ({LEDGER_WINDOW_MINUTES}-Minute Window)
                  </h3>
                  <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
                    Every block, container, item, and entity event captured in the {LEDGER_WINDOW_MINUTES} minutes leading up to this backup.
                  </p>
                </div>
                <span className="rounded-lg bg-teal-50 dark:bg-teal-500/15 border border-teal-500/25 px-2.5 py-1 text-xs font-mono font-bold text-teal-800 dark:text-teal-300">
                  {filteredEvents.length} events
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="h-3.5 w-3.5 text-[#7a847e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={ledgerSearch}
                    onChange={(e) => setLedgerSearch(e.target.value)}
                    placeholder="Filter player, block, or item…"
                    className="w-full min-h-[38px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#111614] pl-9 pr-3 py-1.5 text-xs font-mono text-[#141816] dark:text-white"
                  />
                </div>
                <select
                  value={ledgerAction}
                  onChange={(e) => setLedgerAction(e.target.value)}
                  aria-label="Filter archive ledger action"
                  className="min-h-[38px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#111614] px-3 py-1.5 text-xs text-[#141816] dark:text-white"
                >
                  <option value="all">All Actions</option>
                  <option value="item-">Chest / Item Access</option>
                  <option value="block-break">Block Breaks</option>
                  <option value="block-place">Block Places</option>
                  <option value="entity-kill">Entity Kills</option>
                </select>
              </div>

              {filteredEvents.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#7a847e]">
                  No Ledger events recorded in this backup&rsquo;s {LEDGER_WINDOW_MINUTES}-minute window.
                </div>
              ) : (
                <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
                  {filteredEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="font-mono text-[11px] text-[#7a847e]">
                          {formatIstDateTime(ev.time, { includeSeconds: true })}
                        </span>
                        <span className="font-mono font-bold text-[#141816] dark:text-white">
                          {ev.player}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300 font-mono text-[10px]">
                          {ev.action}
                        </span>
                        <span className="font-semibold text-teal-700 dark:text-teal-300">
                          {ev.object || ev.old_object}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-[#7a847e] shrink-0">
                        {ev.world} @ ({ev.x}, {ev.y}, {ev.z})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

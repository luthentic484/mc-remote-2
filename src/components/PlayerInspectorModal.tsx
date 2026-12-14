import React, { useEffect, useState } from 'react';
import {
  Award,
  Backpack,
  BarChart3,
  Compass,
  Heart,
  RefreshCw,
  Shield,
  Sparkles,
  UserCheck,
  Utensils,
  X,
} from 'lucide-react';
import type { ActionName, PlayerDetailResponse, PlayerItem } from '../types/server';
import { formatDimension, formatMcId, formatPlaytime, getItemBadge } from '../utils/playerFormat';

interface PlayerInspectorModalProps {
  open: boolean;
  inline?: boolean;
  loading: boolean;
  error: string | null;
  detail: PlayerDetailResponse | null;
  serverOnline: boolean;
  onClose: () => void;
  onRefresh: (syncLive: boolean) => void;
  onAction: (action: ActionName, cmd?: string) => void | Promise<void>;
}

type InspectorView = 'inventory' | 'stats' | 'advancements';

interface SlotCellProps {
  item: PlayerItem | null;
  slotLabel?: string;
  selected: boolean;
  onSelect: (item: PlayerItem | null) => void;
}

const SlotCell: React.FC<SlotCellProps> = ({ item, slotLabel, selected, onSelect }) => {
  const badge = item ? getItemBadge(item.id) : null;
  const enchanted = Boolean(item?.enchantments && item.enchantments.length > 0);

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      title={item ? `${item.name}${item.count > 1 ? ` x${item.count}` : ''}` : slotLabel ?? 'Empty slot'}
      className={`relative aspect-square min-h-[38px] sm:min-h-[44px] rounded-lg border flex flex-col items-center justify-center p-0.5 transition-all select-none ${
        selected
          ? 'border-teal-500 ring-2 ring-teal-500/30 bg-teal-50 dark:bg-teal-500/15'
          : item
            ? enchanted
              ? 'border-purple-400/60 dark:border-purple-500/50 bg-[#f6f3ff] dark:bg-[#1e1829] hover:border-purple-500'
              : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] hover:border-teal-500/60'
            : 'border-[#e8eae4] dark:border-[#212a26] bg-[#fafaf8] dark:bg-[#111614] opacity-70'
      }`}
    >
      {item && badge ? (
        <>
          <span className="text-sm sm:text-base leading-none">{badge.emoji}</span>
          <span
            className="mt-0.5 text-[9px] font-bold font-mono leading-none tracking-tight"
            style={{ color: badge.accent }}
          >
            {badge.short}
          </span>
          {enchanted && (
            <span
              aria-hidden="true"
              className="absolute top-0.5 left-0.5 h-1.5 w-1.5 rounded-full bg-purple-500"
            />
          )}
          {item.count > 1 && (
            <span className="absolute bottom-0.5 right-1 text-[10px] font-extrabold font-mono text-[#141816] dark:text-[#eef2f0] leading-none">
              {item.count}
            </span>
          )}
          {item.damage !== undefined && item.damage > 0 && (
            <span className="absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full bg-amber-400" />
          )}
        </>
      ) : (
        <span className="text-[9px] font-mono text-[#94a39c] dark:text-[#4e5b55]">
          {slotLabel ?? ''}
        </span>
      )}
    </button>
  );
};

interface StatBoxProps {
  label: string;
  value: string;
  sub?: string;
}

const StatBox: React.FC<StatBoxProps> = ({ label, value, sub }) => (
  <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3">
    <div className="text-[11px] font-semibold uppercase tracking-wide text-[#525c57] dark:text-[#94a39c]">
      {label}
    </div>
    <div className="mt-1 text-lg font-extrabold font-mono text-[#141816] dark:text-[#eef2f0] tabular-nums">
      {value}
    </div>
    {sub && <div className="mt-0.5 text-[11px] text-[#7a847e] dark:text-[#7f8f88]">{sub}</div>}
  </div>
);

export const PlayerInspectorModal: React.FC<PlayerInspectorModalProps> = ({
  open,
  inline = false,
  loading,
  error,
  detail,
  serverOnline,
  onClose,
  onRefresh,
  onAction,
}) => {
  const [view, setView] = useState<InspectorView>('inventory');
  const [selectedItem, setSelectedItem] = useState<PlayerItem | null>(null);

  useEffect(() => {
    if (!open || inline) return;
    setSelectedItem(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, inline, onClose]);

  useEffect(() => {
    setSelectedItem(null);
  }, [detail?.uuid]);

  if (!inline && !open) return null;

  const invMap = new Map<number, PlayerItem>();
  for (const it of detail?.inventory ?? []) {
    invMap.set(it.slot, it);
  }
  const enderMap = new Map<number, PlayerItem>();
  for (const it of detail?.ender_chest ?? []) {
    enderMap.set(it.slot, it);
  }

  const renderSlotRange = (
    map: Map<number, PlayerItem>,
    start: number,
    endInclusive: number,
  ) => {
    const cells: React.ReactNode[] = [];
    for (let s = start; s <= endInclusive; s += 1) {
      const it = map.get(s) ?? null;
      cells.push(
        <SlotCell
          key={s}
          item={it}
          selected={selectedItem !== null && selectedItem === it}
          onSelect={setSelectedItem}
        />,
      );
    }
    return cells;
  };

  const armorSlots: { label: string; item: PlayerItem | null }[] = [
    { label: 'HELM', item: detail?.armor.helmet ?? null },
    { label: 'CHEST', item: detail?.armor.chestplate ?? null },
    { label: 'LEGS', item: detail?.armor.leggings ?? null },
    { label: 'BOOTS', item: detail?.armor.boots ?? null },
    { label: 'OFF', item: detail?.armor.offhand ?? null },
  ];

  const advPct =
    detail && detail.advancements.total > 0
      ? Math.round((detail.advancements.completed / detail.advancements.total) * 100)
      : 0;

  const innerCard = (
      <div
        className={
          inline
            ? 'w-full flex flex-col bg-white dark:bg-[#151b19]'
            : 'w-full sm:max-w-3xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] shadow-2xl overflow-hidden'
        }
        onClick={(e) => {
          if (!inline) e.stopPropagation();
        }}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="player-inspector-title"
                className="text-lg font-bold font-mono text-[#141816] dark:text-[#eef2f0] truncate"
              >
                {detail?.name ?? (loading ? 'Loading player...' : 'Select a player to inspect inventory')}
              </h2>
              {detail && (
                <>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                      detail.bedrock
                        ? 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30'
                        : 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30'
                    }`}
                  >
                    {detail.bedrock ? 'Bedrock' : 'Java'}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                      detail.online
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                        : 'bg-[#f4f5f2] text-[#525c57] border-[#d6dad2] dark:bg-[#1b2320] dark:text-[#94a39c] dark:border-[#2a3530]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${detail.online ? 'bg-emerald-500' : 'bg-[#94a39c]'}`}
                    />
                    {detail.online ? 'Online' : 'Offline'}
                  </span>
                  {detail.op_level > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30">
                      OP L{detail.op_level}
                    </span>
                  )}
                  {detail.banned && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30">
                      Banned
                    </span>
                  )}
                </>
              )}
            </div>
            {detail && (
              <p className="mt-1 text-xs font-mono text-[#7a847e] dark:text-[#7f8f88] truncate">
                UUID: {detail.uuid}
                {detail.last_seen ? ` · Last Seen: ${detail.last_seen}` : ''}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            {detail && (
              <button
                type="button"
                disabled={loading}
                onClick={() => onRefresh(detail.online && serverOnline)}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-teal-200 dark:border-teal-500/30 bg-teal-50 dark:bg-teal-500/15 px-3 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25 disabled:opacity-50 transition-colors"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>{detail.online && serverOnline ? 'Sync Live' : 'Refresh'}</span>
              </button>
            )}
            {!inline && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close inspector"
                className="h-9 w-9 flex items-center justify-center rounded-xl text-[#7a847e] hover:bg-[#f4f5f2] dark:hover:bg-[#1b2320] transition-colors"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className={inline ? 'p-4 sm:p-5 space-y-5' : 'flex-1 overflow-y-auto p-4 sm:p-6 space-y-5'}>
          {!loading && !detail && !error && (
            <div className="py-8 text-center text-xs text-[#525c57] dark:text-[#94a39c]">
              Pick any player above or enter a username to view their armor, 9×4 inventory, 27-slot Ender Chest, stats, and advancements (works offline too).
            </div>
          )}
          {loading && !detail && (
            <div className="py-12 text-center text-sm text-[#525c57] dark:text-[#94a39c]">
              Reading playerdata NBT, stats, and advancements...
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-3.5 text-xs font-medium text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {detail && (
            <>
              {/* Vitals & Location */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#525c57] dark:text-[#94a39c]">
                    <span className="flex items-center gap-1">
                      <Heart className="h-3.5 w-3.5 text-rose-500" />
                      Health
                    </span>
                    <span className="font-mono">{detail.health ?? '--'} / 20</span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-[#e2e5df] dark:bg-[#232c28] overflow-hidden">
                    <div
                      className="h-full bg-rose-500 rounded-full"
                      style={{ width: `${Math.min(100, Math.max(0, ((detail.health ?? 0) / 20) * 100))}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#525c57] dark:text-[#94a39c]">
                    <span className="flex items-center gap-1">
                      <Utensils className="h-3.5 w-3.5 text-amber-500" />
                      Hunger
                    </span>
                    <span className="font-mono">{detail.food ?? '--'} / 20</span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-[#e2e5df] dark:bg-[#232c28] overflow-hidden">
                    <div
                      className="h-full bg-amber-500 rounded-full"
                      style={{ width: `${Math.min(100, Math.max(0, ((detail.food ?? 0) / 20) * 100))}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#525c57] dark:text-[#94a39c]">
                    <span className="flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
                      XP Level
                    </span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      Lv {detail.xp_level ?? '--'}
                    </span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-[#e2e5df] dark:bg-[#232c28] overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${Math.round((detail.xp_progress ?? 0) * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#525c57] dark:text-[#94a39c]">
                    <span className="flex items-center gap-1">
                      <Compass className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                      Location
                    </span>
                    <span className="capitalize font-mono text-[10px]">{detail.gamemode ?? 'unknown'}</span>
                  </div>
                  <div className="mt-1.5 text-xs font-bold text-[#141816] dark:text-[#eef2f0] truncate">
                    {formatDimension(detail.dimension)}
                  </div>
                  <div className="text-[11px] font-mono text-[#7a847e] dark:text-[#7f8f88] truncate">
                    {detail.pos ? `${detail.pos[0]}, ${detail.pos[1]}, ${detail.pos[2]}` : 'No coordinates'}
                  </div>
                </div>
              </div>

              {/* Quick Moderation Actions */}
              <div className="flex flex-wrap items-center gap-2">
                {detail.op_level > 0 ? (
                  <button
                    type="button"
                    onClick={() => onAction('cmd', `deop ${detail.name}`)}
                    className="min-h-[34px] inline-flex items-center gap-1.5 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300"
                  >
                    <Shield className="h-3.5 w-3.5" />
                    <span>De-OP</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onAction('cmd', `op ${detail.name}`)}
                    className="min-h-[34px] inline-flex items-center gap-1.5 rounded-xl border border-teal-200 dark:border-teal-500/30 bg-teal-50 dark:bg-teal-500/15 px-3 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>Make OP</span>
                  </button>
                )}
                {detail.banned && (
                  <button
                    type="button"
                    onClick={() => onAction('cmd', `pardon ${detail.name}`)}
                    className="min-h-[34px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300"
                  >
                    <span>Unban (Pardon)</span>
                  </button>
                )}
                {detail.online && (
                  <button
                    type="button"
                    onClick={() => onAction('cmd', `kick ${detail.name}`)}
                    className="min-h-[34px] inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300"
                  >
                    <span>Kick</span>
                  </button>
                )}
                {detail.banned && detail.ban_reason && (
                  <span className="text-xs text-rose-600 dark:text-rose-400">
                    Ban reason: {detail.ban_reason}
                  </span>
                )}
              </div>

              {/* View Switcher */}
              <div className="flex gap-1.5 rounded-xl bg-[#f4f5f2] dark:bg-[#111614] p-1 border border-[#e2e5df] dark:border-[#232c28]">
                {(
                  [
                    { id: 'inventory', label: 'Inventory & Ender Chest', icon: Backpack },
                    { id: 'stats', label: 'Statistics', icon: BarChart3 },
                    { id: 'advancements', label: `Advancements (${detail.advancements.completed})`, icon: Award },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = view === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setView(tab.id)}
                      className={`flex-1 min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-white dark:bg-[#1b2320] text-teal-700 dark:text-teal-300 shadow-xs'
                          : 'text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-[#eef2f0]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* INVENTORY VIEW */}
              {view === 'inventory' && (
                <div className="space-y-4">
                  {!detail.has_nbt && (
                    <div className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                      {detail.nbt_error
                        ? `Could not parse playerdata/${detail.uuid}.dat: ${detail.nbt_error}`
                        : `No saved playerdata/${detail.uuid}.dat found yet (or nbtlib is unavailable). Stats from JSON files are still shown under Statistics.`}
                    </div>
                  )}

                  {/* Selected Item Details Bar */}
                  <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] px-3.5 py-2.5 min-h-[52px] flex flex-wrap items-center justify-between gap-2">
                    {selectedItem ? (
                      <>
                        <div>
                          <span className="text-sm font-bold text-[#141816] dark:text-[#eef2f0]">
                            {selectedItem.name}
                          </span>
                          <span className="ml-2 text-xs font-mono text-[#7a847e] dark:text-[#7f8f88]">
                            {selectedItem.id} x{selectedItem.count}
                          </span>
                          {selectedItem.damage !== undefined && selectedItem.damage > 0 && (
                            <span className="ml-2 text-xs font-mono text-amber-600 dark:text-amber-400">
                              (-{selectedItem.damage} durability)
                            </span>
                          )}
                        </div>
                        {selectedItem.enchantments && selectedItem.enchantments.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {selectedItem.enchantments.map((ench) => (
                              <span
                                key={ench}
                                className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300"
                              >
                                {ench}
                              </span>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <span className="text-xs text-[#7a847e] dark:text-[#7f8f88]">
                        Tap or click any occupied slot below to inspect enchantments, item ID, and durability.
                      </span>
                    )}
                  </div>

                  {/* Armor + Offhand */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c] mb-2">
                      Equipped Armor &amp; Offhand
                    </h4>
                    <div className="grid grid-cols-5 sm:grid-cols-9 gap-1.5">
                      {armorSlots.map((slot) => (
                        <SlotCell
                          key={slot.label}
                          item={slot.item}
                          slotLabel={slot.label}
                          selected={selectedItem !== null && selectedItem === slot.item}
                          onSelect={setSelectedItem}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Main Inventory + Hotbar */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c] mb-2">
                      Inventory (27) &amp; Hotbar (9)
                    </h4>
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-9 gap-1.5">{renderSlotRange(invMap, 9, 35)}</div>
                      <div className="pt-1 border-t border-dashed border-[#d6dad2] dark:border-[#2a3530] grid grid-cols-9 gap-1.5">
                        {renderSlotRange(invMap, 0, 8)}
                      </div>
                    </div>
                  </div>

                  {/* Ender Chest */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c] mb-2">
                      Ender Chest (27 Slots)
                    </h4>
                    <div className="grid grid-cols-9 gap-1.5">{renderSlotRange(enderMap, 0, 26)}</div>
                  </div>
                </div>
              )}

              {/* STATS VIEW */}
              {view === 'stats' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <StatBox label="Playtime" value={formatPlaytime(detail.stats.playtime_sec)} />
                    <StatBox
                      label="Mob / Player Kills"
                      value={`${detail.stats.mob_kills} / ${detail.stats.player_kills}`}
                    />
                    <StatBox
                      label="Deaths"
                      value={String(detail.stats.deaths)}
                      sub={`Alive: ${formatPlaytime(detail.stats.time_since_death_sec)}`}
                    />
                    <StatBox label="Blocks Mined" value={detail.stats.blocks_mined.toLocaleString()} />
                    <StatBox label="Walked" value={`${detail.stats.walk_blocks.toLocaleString()} m`} />
                    <StatBox label="Elytra Flown" value={`${detail.stats.elytra_blocks.toLocaleString()} m`} />
                    <StatBox label="Jumps" value={detail.stats.jumps.toLocaleString()} />
                    <StatBox
                      label="Dmg Dealt / Taken"
                      value={`${detail.stats.damage_dealt} / ${detail.stats.damage_taken}`}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c] mb-2.5">
                        Top Blocks Mined
                      </h4>
                      {detail.stats.top_mined.length === 0 ? (
                        <p className="text-xs text-[#7a847e]">No mined block stats recorded.</p>
                      ) : (
                        <div className="space-y-2">
                          {detail.stats.top_mined.map((entry) => (
                            <div key={entry.id} className="flex items-center justify-between text-xs">
                              <span className="font-medium text-[#141816] dark:text-[#eef2f0] truncate">
                                {formatMcId(entry.id)}
                              </span>
                              <span className="font-mono font-bold text-teal-700 dark:text-teal-400">
                                {entry.count.toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c] mb-2.5">
                        Top Mobs Defeated
                      </h4>
                      {detail.stats.top_killed.length === 0 ? (
                        <p className="text-xs text-[#7a847e]">No mob kill stats recorded.</p>
                      ) : (
                        <div className="space-y-2">
                          {detail.stats.top_killed.map((entry) => (
                            <div key={entry.id} className="flex items-center justify-between text-xs">
                              <span className="font-medium text-[#141816] dark:text-[#eef2f0] truncate">
                                {formatMcId(entry.id)}
                              </span>
                              <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                                {entry.count.toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ADVANCEMENTS VIEW */}
              {view === 'advancements' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-4">
                    <div className="flex items-center justify-between text-sm font-bold text-[#141816] dark:text-[#eef2f0]">
                      <span>Advancement Progress</span>
                      <span className="font-mono text-teal-700 dark:text-teal-400">
                        {detail.advancements.completed} / {detail.advancements.total} ({advPct}%)
                      </span>
                    </div>
                    <div className="mt-2.5 h-2.5 rounded-full bg-[#e2e5df] dark:bg-[#232c28] overflow-hidden">
                      <div className="h-full bg-teal-600 dark:bg-teal-400 rounded-full" style={{ width: `${advPct}%` }} />
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c] mb-2">
                      Recent Completed Advancements
                    </h4>
                    {detail.advancements.recent.length === 0 ? (
                      <p className="text-xs text-[#7a847e]">No advancements unlocked yet.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {detail.advancements.recent.map((adv) => (
                          <span
                            key={adv}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300"
                          >
                            <Award className="h-3.5 w-3.5" />
                            <span>{adv}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
  );

  if (inline) return innerCard;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-inspector-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      {innerCard}
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Backpack,
  BarChart3,
  ChevronRight,
  Compass,
  Heart,
  PackageOpen,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  UserCheck,
  Utensils,
  X,
} from 'lucide-react';
import type { ActionName, PlayerDetailResponse, PlayerItem } from '../types/server';
import {
  formatDimension,
  formatMcId,
  formatPlaytime,
  getItemBadge,
  getItemTextureCandidates,
  getPlayerHeadUrl,
  getSpecialItemSvgKey,
  isBundleItem,
  isContainerItem,
  itemMatchesSearch,
} from '../utils/playerFormat';

interface PlayerInspectorModalProps {
  open: boolean;
  inline?: boolean;
  loading: boolean;
  error: string | null;
  detail: PlayerDetailResponse | null;
  serverOnline: boolean;
  isViewer?: boolean;
  onClose: () => void;
  onRefresh: (syncLive: boolean) => void;
  onAction: (action: ActionName, cmd?: string) => void | Promise<void>;
}

type InspectorView = 'inventory' | 'stats' | 'advancements';

const SpecialEntitySvg: React.FC<{ kind: 'chest' | 'ender_chest' | 'shield' | 'trident' }> = ({
  kind,
}) => {
  if (kind === 'chest' || kind === 'ender_chest') {
    const isEnder = kind === 'ender_chest';
    const base = isEnder ? '#1f3636' : '#9c6829';
    const trim = isEnder ? '#0f1c1c' : '#5e3c14';
    const latch = isEnder ? '#5eead4' : '#cbd5e1';
    return (
      <svg viewBox="0 0 16 16" className="w-7 h-7 sm:w-8 sm:h-8" shapeRendering="crispEdges">
        <rect x="2" y="2" width="12" height="12" fill={trim} />
        <rect x="3" y="3" width="10" height="4" fill={base} />
        <rect x="3" y="8" width="10" height="5" fill={base} />
        <rect x="2" y="6" width="12" height="2" fill={trim} />
        <rect x="7" y="6" width="2" height="3" fill={latch} />
      </svg>
    );
  }
  if (kind === 'shield') {
    return (
      <svg viewBox="0 0 16 16" className="w-7 h-7 sm:w-8 sm:h-8" shapeRendering="crispEdges">
        <rect x="3" y="2" width="10" height="9" fill="#94a3b8" />
        <rect x="4" y="3" width="8" height="8" fill="#8b5a2b" />
        <rect x="5" y="11" width="6" height="2" fill="#94a3b8" />
        <rect x="7" y="13" width="2" height="2" fill="#94a3b8" />
        <rect x="6" y="4" width="4" height="6" fill="#a16a38" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="w-7 h-7 sm:w-8 sm:h-8" shapeRendering="crispEdges">
      <rect x="10" y="2" width="1" height="4" fill="#2dd4bf" />
      <rect x="12" y="1" width="1" height="4" fill="#2dd4bf" />
      <rect x="13" y="3" width="1" height="4" fill="#2dd4bf" />
      <rect x="10" y="5" width="3" height="2" fill="#5eead4" />
      <rect x="7" y="7" width="2" height="2" fill="#14b8a6" />
      <rect x="5" y="9" width="2" height="2" fill="#14b8a6" />
      <rect x="3" y="11" width="2" height="2" fill="#0d9488" />
    </svg>
  );
};

const MinecraftItemSprite: React.FC<{ item: PlayerItem }> = ({ item }) => {
  const special = getSpecialItemSvgKey(item.id);
  const candidates = useMemo(() => getItemTextureCandidates(item.id), [item.id]);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [item.id]);

  if (special) {
    return <SpecialEntitySvg kind={special} />;
  }

  const src = candidates[idx];
  if (src) {
    return (
      <img
        src={src}
        alt={item.name}
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => setIdx((prev) => prev + 1)}
        style={{ imageRendering: 'pixelated' }}
        className="w-7 h-7 sm:w-8 sm:h-8 object-contain pointer-events-none select-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]"
      />
    );
  }

  const badge = getItemBadge(item.id);
  return (
    <div className="flex flex-col items-center justify-center leading-none">
      <span className="text-sm sm:text-base">{badge.emoji}</span>
      <span className="mt-0.5 text-[8px] font-bold font-mono" style={{ color: badge.accent }}>
        {badge.short}
      </span>
    </div>
  );
};

interface SlotCellProps {
  item: PlayerItem | null;
  slotLabel?: string;
  selected: boolean;
  dimmed?: boolean;
  highlighted?: boolean;
  onSelect: (item: PlayerItem | null) => void;
  onHover?: (item: PlayerItem | null) => void;
}

const SlotCell: React.FC<SlotCellProps> = ({
  item,
  slotLabel,
  selected,
  dimmed = false,
  highlighted = false,
  onSelect,
  onHover,
}) => {
  const enchanted = Boolean(item?.enchantments && item.enchantments.length > 0);
  const nestedCount = item?.contents?.length ?? 0;
  const containerLike = isContainerItem(item);

  const dmgRatio = useMemo(() => {
    if (!item?.damage || item.damage <= 0) return null;
    const maxD = item.max_damage && item.max_damage > 0 ? item.max_damage : item.damage > 400 ? 2031 : 407;
    return Math.max(0.05, Math.min(1, 1 - item.damage / maxD));
  }, [item?.damage, item?.max_damage]);

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      onMouseEnter={() => onHover?.(item)}
      onMouseLeave={() => onHover?.(null)}
      title={
        item
          ? `${item.name}${item.count > 1 ? ` x${item.count}` : ''}${
              nestedCount > 0 ? ` (${nestedCount} inside)` : ''
            }`
          : slotLabel ?? 'Empty slot'
      }
      className={`relative aspect-square min-h-[42px] sm:min-h-[50px] rounded-lg border flex flex-col items-center justify-center p-1 transition-all select-none ${
        dimmed ? 'opacity-25' : ''
      } ${
        selected
          ? 'border-teal-400 ring-2 ring-teal-500/40 bg-[#1a332f]'
          : highlighted
            ? 'border-amber-400 ring-2 ring-amber-400/35 bg-[#292415]'
            : item
              ? enchanted
                ? 'border-purple-400/75 bg-[#221a30] hover:border-purple-300 shadow-[inset_0_0_12px_rgba(168,85,247,0.22)]'
                : 'border-[#33403a] bg-[#1e2623] hover:border-teal-400/70'
              : 'border-[#252e2a] bg-[#141a18] opacity-80'
      }`}
    >
      {item ? (
        <>
          <MinecraftItemSprite item={item} />

          {enchanted && (
            <span
              aria-hidden="true"
              className="absolute top-1 left-1 h-1.5 w-1.5 rounded-full bg-purple-400 shadow-[0_0_6px_#c084fc]"
            />
          )}

          {containerLike && (
            <span
              className={`absolute top-0.5 right-0.5 rounded px-1 py-[1px] text-[9px] font-extrabold font-mono leading-none ${
                nestedCount > 0
                  ? 'bg-purple-600 text-white'
                  : 'bg-[#2c3833] text-[#94a39c]'
              }`}
            >
              {nestedCount > 0 ? `+${nestedCount}` : 'BOX'}
            </span>
          )}

          {item.count > 1 && (
            <span
              className="absolute bottom-0.5 right-1 text-[11px] font-extrabold font-mono text-white leading-none"
              style={{ textShadow: '1px 1px 0 #000, -1px -1px 0 #000' }}
            >
              {item.count}
            </span>
          )}

          {dmgRatio !== null && (
            <span className="absolute bottom-0.5 left-1 right-1 h-1 rounded-full bg-black/80 overflow-hidden">
              <span
                className={`block h-full ${
                  dmgRatio > 0.55 ? 'bg-emerald-400' : dmgRatio > 0.25 ? 'bg-amber-400' : 'bg-rose-500'
                }`}
                style={{ width: `${Math.round(dmgRatio * 100)}%` }}
              />
            </span>
          )}
        </>
      ) : (
        <span className="text-[9px] font-mono text-[#526059]">{slotLabel ?? ''}</span>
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
  isViewer = false,
  onClose,
  onRefresh,
  onAction,
}) => {
  const [view, setView] = useState<InspectorView>('inventory');
  const [selectedItem, setSelectedItem] = useState<PlayerItem | null>(null);
  const [hoveredItem, setHoveredItem] = useState<PlayerItem | null>(null);
  const [containerStack, setContainerStack] = useState<PlayerItem[]>([]);
  const [itemSearch, setItemSearch] = useState('');
  const [headErr, setHeadErr] = useState(false);

  useEffect(() => {
    if (!open || inline) return;
    setSelectedItem(null);
    setHoveredItem(null);
    setContainerStack([]);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, inline, onClose]);

  useEffect(() => {
    setSelectedItem(null);
    setHoveredItem(null);
    setContainerStack([]);
    setHeadErr(false);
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

  const armorSlots: { label: string; item: PlayerItem | null }[] = [
    { label: 'HELM', item: detail?.armor.helmet ?? null },
    { label: 'CHEST', item: detail?.armor.chestplate ?? null },
    { label: 'LEGS', item: detail?.armor.leggings ?? null },
    { label: 'BOOTS', item: detail?.armor.boots ?? null },
    { label: 'OFF', item: detail?.armor.offhand ?? null },
  ];

  const allContainers = detail
    ? [
        ...armorSlots.map((a) => a.item).filter((x): x is PlayerItem => Boolean(x)),
        ...(detail.inventory ?? []),
        ...(detail.ender_chest ?? []),
      ].filter((it) => isContainerItem(it))
    : [];

  const handleSelectSlot = (it: PlayerItem | null, fromContainer = false) => {
    setSelectedItem(it);
    if (!it) {
      if (!fromContainer) setContainerStack([]);
      return;
    }
    if (isContainerItem(it)) {
      if (fromContainer) {
        setContainerStack((prev) => [...prev.filter((p) => p !== it), it]);
      } else {
        setContainerStack([it]);
      }
    } else if (!fromContainer) {
      setContainerStack([]);
    }
  };

  const activeContainer = containerStack[containerStack.length - 1] ?? null;
  const activeInspectItem = hoveredItem ?? selectedItem;

  const renderSlotRange = (
    map: Map<number, PlayerItem>,
    start: number,
    endInclusive: number,
    showHotbarNum = false,
  ) => {
    const qTrim = itemSearch.trim();
    const cells: React.ReactNode[] = [];
    for (let s = start; s <= endInclusive; s += 1) {
      const it = map.get(s) ?? null;
      const matched = qTrim ? Boolean(it && itemMatchesSearch(it, qTrim)) : true;
      cells.push(
        <SlotCell
          key={s}
          item={it}
          slotLabel={showHotbarNum ? String(s + 1) : undefined}
          dimmed={Boolean(qTrim && it && !matched)}
          highlighted={Boolean(qTrim && matched)}
          selected={selectedItem !== null && selectedItem === it}
          onSelect={(clicked) => handleSelectSlot(clicked, false)}
          onHover={setHoveredItem}
        />,
      );
    }
    return cells;
  };

  const advPct =
    detail && detail.advancements.total > 0
      ? Math.round((detail.advancements.completed / detail.advancements.total) * 100)
      : 0;

  const headUrl = detail && !headErr ? getPlayerHeadUrl(detail.name, detail.bedrock) : null;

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
        <div className="flex items-center gap-3 min-w-0">
          {detail && (
            <div className="h-11 w-11 shrink-0 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#191f1d] flex items-center justify-center overflow-hidden">
              {headUrl ? (
                <img
                  src={headUrl}
                  alt={detail.name}
                  onError={() => setHeadErr(true)}
                  style={{ imageRendering: 'pixelated' }}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-sm font-extrabold font-mono text-teal-400">
                  {detail.name.replace(/^\./, '').slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
          )}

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
            Pick any player above or enter a username to view their sprites, armor, 9×4 inventory, 27-slot Ender Chest, Shulker Boxes, Bundles, stats, and advancements.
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
            {!detail.has_nbt && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                {detail.nbt_error
                  ? `Could not read players/data/${detail.uuid}.dat: ${detail.nbt_error}`
                  : `No saved players/data/${detail.uuid}.dat (or playerdata/${detail.uuid}.dat) found yet — join once or click Sync Live while online.`}
              </div>
            )}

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
            {!isViewer && (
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
            )}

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
                {/* Item Search + Container Quick-Open Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="relative flex-1 sm:max-w-xs">
                    <Search className="h-3.5 w-3.5 text-[#7a847e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={itemSearch}
                      onChange={(e) => setItemSearch(e.target.value)}
                      placeholder="Find item, enchant, or shulker contents..."
                      aria-label="Search player items and shulker contents"
                      className="w-full min-h-[38px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#111614] pl-8 pr-3 py-1.5 text-xs text-[#141816] dark:text-[#eef2f0] focus:outline-none focus:ring-2 focus:ring-teal-500/35"
                    />
                  </div>

                  {allContainers.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-[#7a847e]">Containers:</span>
                      {allContainers.map((box, idx) => {
                        const isOpen = activeContainer === box;
                        const cnt = box.contents?.length ?? 0;
                        return (
                          <button
                            key={`${box.id}-${box.slot}-${idx}`}
                            type="button"
                            onClick={() => handleSelectSlot(box, false)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
                              isOpen
                                ? 'border-purple-500 bg-purple-600 text-white'
                                : 'border-purple-300/60 dark:border-purple-500/35 bg-purple-50 dark:bg-purple-500/15 text-purple-800 dark:text-purple-200 hover:border-purple-400'
                            }`}
                          >
                            <PackageOpen className="h-3 w-3" />
                            <span className="truncate max-w-[120px]">{box.name}</span>
                            <span className="font-mono opacity-80">({cnt})</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Live Hover / Selected Item Tooltip Strip */}
                <div className="rounded-xl border border-[#2b3430] bg-[#141918] px-3.5 py-2.5 min-h-[54px] flex flex-wrap items-center justify-between gap-2 text-[#eef2f0]">
                  {activeInspectItem ? (
                    <>
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-9 w-9 shrink-0 rounded-lg border border-[#33403a] bg-[#1e2623] flex items-center justify-center">
                          <MinecraftItemSprite item={activeInspectItem} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-white truncate">
                              {activeInspectItem.name}
                            </span>
                            {activeInspectItem.count > 1 && (
                              <span className="rounded bg-[#25302c] px-1.5 py-0.5 text-[11px] font-mono font-bold text-teal-300">
                                x{activeInspectItem.count}
                              </span>
                            )}
                            {isContainerItem(activeInspectItem) && (
                              <span className="rounded bg-purple-500/25 border border-purple-400/35 px-1.5 py-0.5 text-[10px] font-bold text-purple-200">
                                {activeInspectItem.contents?.length ?? 0} stacks inside
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-[#8da096] truncate">
                            {activeInspectItem.id}
                            {activeInspectItem.damage !== undefined && activeInspectItem.damage > 0
                              ? ` · -${activeInspectItem.damage} dmg`
                              : ''}
                          </div>
                        </div>
                      </div>
                      {activeInspectItem.enchantments && activeInspectItem.enchantments.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {activeInspectItem.enchantments.map((ench) => (
                            <span
                              key={ench}
                              className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-purple-500/25 border border-purple-400/30 text-purple-200"
                            >
                              {ench}
                            </span>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <span className="text-xs text-[#8da096]">
                      Hover any slot to inspect enchantments &amp; durability. Click any Shulker Box or Bundle to open its contents.
                    </span>
                  )}
                </div>

                {/* Shulker Box / Bundle Interactive Contents Panel */}
                {activeContainer && (
                  <div className="rounded-2xl border-2 border-purple-500/45 bg-[#181322] p-3.5 sm:p-4 space-y-3 text-white shadow-lg">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                        <PackageOpen className="h-4 w-4 text-purple-300" />
                        {containerStack.map((crumb, idx) => (
                          <React.Fragment key={`${crumb.id}-${idx}`}>
                            {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-purple-400" />}
                            <button
                              type="button"
                              onClick={() => setContainerStack(containerStack.slice(0, idx + 1))}
                              className={`hover:underline ${
                                idx === containerStack.length - 1 ? 'text-purple-100' : 'text-purple-300'
                              }`}
                            >
                              {crumb.name}
                            </button>
                          </React.Fragment>
                        ))}
                        <span className="ml-1 rounded-md bg-purple-500/25 px-2 py-0.5 text-[10px] font-mono text-purple-200">
                          {isBundleItem(activeContainer.id)
                            ? `Bundle · ${activeContainer.contents?.length ?? 0} stacks`
                            : `Shulker Box · ${activeContainer.contents?.length ?? 0}/27 slots`}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setContainerStack([])}
                        className="rounded-lg border border-purple-400/30 bg-purple-950/60 px-2.5 py-1 text-[11px] font-semibold text-purple-200 hover:bg-purple-900/60"
                      >
                        Close Box
                      </button>
                    </div>

                    {(activeContainer.contents?.length ?? 0) === 0 ? (
                      <div className="rounded-xl border border-dashed border-purple-400/30 py-5 text-center text-xs text-purple-300">
                        This {isBundleItem(activeContainer.id) ? 'bundle' : 'shulker box'} is completely empty.
                      </div>
                    ) : isBundleItem(activeContainer.id) ? (
                      <div className="grid grid-cols-6 sm:grid-cols-9 gap-1.5">
                        {activeContainer.contents!.map((sub, bIdx) => (
                          <SlotCell
                            key={`${sub.id}-${bIdx}`}
                            item={sub}
                            dimmed={Boolean(itemSearch.trim() && !itemMatchesSearch(sub, itemSearch))}
                            highlighted={Boolean(itemSearch.trim() && itemMatchesSearch(sub, itemSearch))}
                            selected={selectedItem === sub}
                            onSelect={(clicked) => handleSelectSlot(clicked, true)}
                            onHover={setHoveredItem}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-9 gap-1.5">
                        {(() => {
                          const shMap = new Map<number, PlayerItem>();
                          for (const sub of activeContainer.contents ?? []) {
                            shMap.set(sub.slot, sub);
                          }
                          const cells: React.ReactNode[] = [];
                          for (let s = 0; s <= 26; s += 1) {
                            const sub = shMap.get(s) ?? null;
                            const qTrim = itemSearch.trim();
                            const m = qTrim ? Boolean(sub && itemMatchesSearch(sub, qTrim)) : true;
                            cells.push(
                              <SlotCell
                                key={s}
                                item={sub}
                                dimmed={Boolean(qTrim && sub && !m)}
                                highlighted={Boolean(qTrim && m)}
                                selected={selectedItem !== null && selectedItem === sub}
                                onSelect={(clicked) => handleSelectSlot(clicked, true)}
                                onHover={setHoveredItem}
                              />,
                            );
                          }
                          return cells;
                        })()}
                      </div>
                    )}
                  </div>
                )}

                {/* Unified Minecraft Inventory Frame */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* Armor + Main Inventory + Hotbar */}
                  <div className="lg:col-span-7 rounded-2xl border border-[#2a332f] bg-[#131817] p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#94a39c]">
                        Armor &amp; Offhand
                      </h4>
                      <span className="text-[11px] font-mono text-[#6b7d75]">
                        {detail.inventory.length}/36 slots filled
                      </span>
                    </div>

                    <div className="grid grid-cols-5 sm:grid-cols-9 gap-1.5">
                      {armorSlots.map((slot) => (
                        <SlotCell
                          key={slot.label}
                          item={slot.item}
                          slotLabel={slot.label}
                          dimmed={Boolean(
                            itemSearch.trim() && slot.item && !itemMatchesSearch(slot.item, itemSearch),
                          )}
                          highlighted={Boolean(
                            itemSearch.trim() && slot.item && itemMatchesSearch(slot.item, itemSearch),
                          )}
                          selected={selectedItem !== null && selectedItem === slot.item}
                          onSelect={(clicked) => handleSelectSlot(clicked, false)}
                          onHover={setHoveredItem}
                        />
                      ))}
                    </div>

                    <div className="pt-1 space-y-1.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#94a39c]">
                        Inventory (27) &amp; Hotbar (1–9)
                      </h4>
                      <div className="grid grid-cols-9 gap-1.5">{renderSlotRange(invMap, 9, 35)}</div>
                      <div className="pt-1.5 border-t border-dashed border-[#2b3732] grid grid-cols-9 gap-1.5">
                        {renderSlotRange(invMap, 0, 8, true)}
                      </div>
                    </div>
                  </div>

                  {/* Ender Chest Side Panel */}
                  <div className="lg:col-span-5 rounded-2xl border border-purple-500/30 bg-[#15131c] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300">
                        Ender Chest (27 Slots)
                      </h4>
                      <span className="text-[11px] font-mono text-purple-300/70">
                        {detail.ender_chest.length}/27 used
                      </span>
                    </div>
                    <div className="grid grid-cols-9 lg:grid-cols-9 gap-1.5">
                      {renderSlotRange(enderMap, 0, 26)}
                    </div>
                  </div>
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

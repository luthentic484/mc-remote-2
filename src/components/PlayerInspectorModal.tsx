import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  detectSwipeAxisLock,
  evaluateSheetDismiss,
  shouldIgnoreSwipeTarget,
  type SwipeAxisLock,
} from '../utils/swipeGestures';
import {
  Award,
  Backpack,
  BarChart3,
  Compass,
  Eye,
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
import { formatIstDateTime } from '../utils/istTime';
import {
  calcBundleFullness,
  collectNestedContainerPaths,
  formatDimension,
  formatEnchantmentRoman,
  formatMcId,
  formatPlaytime,
  getDefaultMaxDamage,
  getPlayerHeadUrl,
  isBundleItem,
  isContainerItem,
  itemMatchesSearch,
} from '../utils/playerFormat';
import { ADVANCEMENTS_CATALOG } from '../utils/advancementsCatalog';
import {
  MinecraftItemSprite,
  MinecraftTooltip,
  NestedContainerPanel,
  SlotCell,
} from './MinecraftItemWidgets';
import { PlayerAdvancementsView } from './PlayerAdvancementsView';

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
  const [viewDir, setViewDir] = useState<'next' | 'prev' | 'none'>('none');
  const [selectedItem, setSelectedItem] = useState<PlayerItem | null>(null);
  const [hoveredItem, setHoveredItem] = useState<PlayerItem | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [advancedTooltips, setAdvancedTooltips] = useState(true);
  const [containerSourceRoot, setContainerSourceRoot] = useState<string | null>(null);
  const [containerStack, setContainerStack] = useState<PlayerItem[]>([]);
  const [itemSearch, setItemSearch] = useState('');
  const [headErr, setHeadErr] = useState(false);
  const [modalDragY, setModalDragY] = useState(0);
  const sheetDragRef = useRef<{
    startX: number;
    startY: number;
    lastY: number;
    lastTime: number;
    velY: number;
    lock: SwipeAxisLock;
  } | null>(null);
  const bodySwipeRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    lock: SwipeAxisLock;
  } | null>(null);

  const changeView = (next: InspectorView) => {
    const order: InspectorView[] = ['inventory', 'stats', 'advancements'];
    const fi = order.indexOf(view);
    const ti = order.indexOf(next);
    setViewDir(ti > fi ? 'next' : ti < fi ? 'prev' : 'none');
    setView(next);
  };

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open || inline) return;
    setSelectedItem(null);
    setHoveredItem(null);
    setCursorPos(null);
    setContainerSourceRoot(null);
    setContainerStack([]);
  }, [open, inline]);

  useEffect(() => {
    if (!open || inline) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, inline]);

  useEffect(() => {
    setSelectedItem(null);
    setHoveredItem(null);
    setCursorPos(null);
    setContainerSourceRoot(null);
    setContainerStack([]);
    setHeadErr(false);
  }, [detail?.uuid]);

  const armorSlots: { label: string; item: PlayerItem | null }[] = useMemo(
    () => [
      { label: 'HELM', item: detail?.armor.helmet ?? null },
      { label: 'CHEST', item: detail?.armor.chestplate ?? null },
      { label: 'LEGS', item: detail?.armor.leggings ?? null },
      { label: 'BOOTS', item: detail?.armor.boots ?? null },
      { label: 'OFF', item: detail?.armor.offhand ?? null },
    ],
    [detail?.armor],
  );

  const containerTreePaths = useMemo(() => {
    if (!detail) return [];
    const armorItems = armorSlots.map((a) => a.item).filter((x): x is PlayerItem => Boolean(x));
    return collectNestedContainerPaths<PlayerItem>([
      { rootLabel: 'Armor', items: armorItems },
      { rootLabel: 'Inventory', items: detail.inventory ?? [] },
      { rootLabel: 'Ender Chest', items: detail.ender_chest ?? [] },
    ]);
  }, [detail, armorSlots]);

  if (!inline && !open) return null;

  const invMap = new Map<number, PlayerItem>();
  for (const it of detail?.inventory ?? []) {
    invMap.set(it.slot, it);
  }
  const enderMap = new Map<number, PlayerItem>();
  for (const it of detail?.ender_chest ?? []) {
    enderMap.set(it.slot, it);
  }

  const handleSelectSlot = (it: PlayerItem | null, rootLabel: string, fromContainer = false) => {
    setSelectedItem(it);
    if (!it) {
      if (!fromContainer) {
        setContainerSourceRoot(null);
        setContainerStack([]);
      }
      return;
    }
    if (isContainerItem(it)) {
      if (fromContainer) {
        setContainerStack((prev) => [...prev.filter((p) => p !== it), it]);
      } else {
        setContainerSourceRoot(rootLabel);
        setContainerStack([it]);
      }
    } else if (!fromContainer) {
      setContainerSourceRoot(null);
      setContainerStack([]);
    }
  };

  const handleHoverStart = (it: PlayerItem | null, e: React.MouseEvent<HTMLButtonElement>) => {
    setHoveredItem(it);
    setCursorPos(it ? { x: e.clientX, y: e.clientY } : null);
  };

  const handleHoverMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    setCursorPos({ x: e.clientX, y: e.clientY });
  };

  const handleHoverEnd = () => {
    setHoveredItem(null);
    setCursorPos(null);
  };

  const activeContainer = containerStack[containerStack.length - 1] ?? null;
  const activeInspectItem = hoveredItem ?? selectedItem;

  const renderSlotRange = (
    map: Map<number, PlayerItem>,
    rootLabel: string,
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
          onSelect={(clicked) => handleSelectSlot(clicked, rootLabel, false)}
          onHoverStart={handleHoverStart}
          onHoverMove={handleHoverMove}
          onHoverEnd={handleHoverEnd}
        />,
      );
    }
    return cells;
  };

  const headUrl = detail && !headErr ? getPlayerHeadUrl(detail.name, detail.bedrock) : null;
  const advTotal = detail?.advancements.total || ADVANCEMENTS_CATALOG.length;

  const innerCard = (
    <div
      style={!inline && modalDragY > 0 ? { transform: `translate3d(0, ${modalDragY}px, 0)` } : undefined}
      className={
        inline
          ? 'w-full flex flex-col bg-white dark:bg-[#151b19]'
          : `w-full sm:max-w-4xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] shadow-2xl overflow-hidden ${
              modalDragY > 0
                ? 'transition-none'
                : 'mc-anim-modal transition-transform duration-200 mc-spring-transition'
            }`
      }
      onClick={(e) => {
        if (!inline) e.stopPropagation();
      }}
    >
      {/* Header (Swipe down on mobile sheet to close) */}
      <div
        onTouchStart={(e) => {
          if (inline || e.touches.length !== 1) return;
          const t = e.touches[0];
          sheetDragRef.current = {
            startX: t.clientX,
            startY: t.clientY,
            lastY: t.clientY,
            lastTime: performance.now(),
            velY: 0,
            lock: 'pending',
          };
        }}
        onTouchMove={(e) => {
          const st = sheetDragRef.current;
          if (!st || inline || e.touches.length !== 1) return;
          const t = e.touches[0];
          const dx = t.clientX - st.startX;
          const dy = t.clientY - st.startY;
          if (st.lock === 'pending') {
            if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return;
            st.lock = detectSwipeAxisLock(dy, dx, 8);
          }
          if (st.lock !== 'horizontal') return;
          const now = performance.now();
          const dt = Math.max(8, now - st.lastTime);
          st.velY = (t.clientY - st.lastY) / dt;
          st.lastY = t.clientY;
          st.lastTime = now;
          if (dy > 0) setModalDragY(Math.round(dy));
        }}
        onTouchEnd={() => {
          const st = sheetDragRef.current;
          sheetDragRef.current = null;
          if (!st || inline) {
            setModalDragY(0);
            return;
          }
          const res = evaluateSheetDismiss(st.lastY - st.startY, st.velY, 90);
          setModalDragY(0);
          if (st.lock === 'horizontal' && res.dismiss) {
            onClose();
          }
        }}
        onTouchCancel={() => {
          sheetDragRef.current = null;
          setModalDragY(0);
        }}
        className="px-4 sm:px-6 pt-2.5 pb-4 sm:py-4 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-col gap-2"
      >
        {!inline && (
          <span
            aria-hidden="true"
            className="sm:hidden mx-auto h-1 w-10 rounded-full bg-[#d6dad2] dark:bg-[#2a3530]"
          />
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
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
                {detail.last_seen
                  ? ` · Last Seen: ${formatIstDateTime(detail.last_seen, { includeSeconds: false })}`
                  : ''}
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
              className="h-9 w-9 flex items-center justify-center rounded-xl text-[#7a847e] hover:bg-[#f4f5f2] dark:hover:bg-[#1b2320] active:scale-95 transition-all"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          )}
        </div>
        </div>
      </div>

      {/* Body */}
      <div
        onTouchStart={(e) => {
          if (inline || e.touches.length !== 1 || shouldIgnoreSwipeTarget(e.target)) return;
          bodySwipeRef.current = {
            startX: e.touches[0].clientX,
            startY: e.touches[0].clientY,
            lastX: e.touches[0].clientX,
            lock: 'pending',
          };
        }}
        onTouchMove={(e) => {
          const st = bodySwipeRef.current;
          if (!st || inline || e.touches.length !== 1) return;
          const t = e.touches[0];
          const dx = t.clientX - st.startX;
          const dy = t.clientY - st.startY;
          if (st.lock === 'pending') {
            st.lock = detectSwipeAxisLock(dx, dy, 12);
          }
          st.lastX = t.clientX;
        }}
        onTouchEnd={() => {
          const st = bodySwipeRef.current;
          bodySwipeRef.current = null;
          if (!st || inline || st.lock !== 'horizontal') return;
          const dx = st.lastX - st.startX;
          const order: InspectorView[] = ['inventory', 'stats', 'advancements'];
          const idx = order.indexOf(view);
          if (dx < -54 && idx < order.length - 1) changeView(order[idx + 1]);
          else if (dx > 54 && idx > 0) changeView(order[idx - 1]);
        }}
        onTouchCancel={() => {
          bodySwipeRef.current = null;
        }}
        className={inline ? 'p-4 sm:p-5 space-y-5' : 'flex-1 overflow-y-auto p-4 sm:p-6 space-y-5'}
      >
        {!loading && !detail && !error && (
          <div className="py-8 text-center text-xs text-[#525c57] dark:text-[#94a39c]">
            Pick any player above or enter a username to view classic Minecraft inventory sprites, enchantments, deep Shulker/Bundle trees, stats, and advancements.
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
                  {
                    id: 'advancements',
                    label: `Advancements (${detail.advancements.completed}/${advTotal})`,
                    icon: Award,
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = view === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => changeView(tab.id)}
                    className={`flex-1 min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold active:scale-95 transition-all duration-150 mc-spring-transition ${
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
              <div
                key="view-inventory"
                className={`space-y-4 ${
                  viewDir === 'next' ? 'mc-anim-tab-next' : viewDir === 'prev' ? 'mc-anim-tab-prev' : 'mc-anim-fade-up'
                }`}
              >
                {/* Item Search + F3+H Tooltips Toggle + Nested Containers Tree Pills */}
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="relative flex-1 sm:max-w-sm">
                      <Search className="h-3.5 w-3.5 text-[#7a847e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={itemSearch}
                        onChange={(e) => setItemSearch(e.target.value)}
                        placeholder="Find item, enchant, shulker, or bundle contents..."
                        aria-label="Search player items and shulker contents"
                        className="w-full min-h-[38px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#111614] pl-8 pr-3 py-1.5 text-xs text-[#141816] dark:text-[#eef2f0] focus:outline-none focus:ring-2 focus:ring-teal-500/35"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setAdvancedTooltips((prev) => !prev)}
                      aria-pressed={advancedTooltips}
                      className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        advancedTooltips
                          ? 'border-purple-400/60 bg-purple-50 dark:bg-purple-500/15 text-purple-800 dark:text-purple-200'
                          : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#111614] text-[#525c57] dark:text-[#94a39c]'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>F3+H Advanced Tooltips: {advancedTooltips ? 'ON' : 'OFF'}</span>
                    </button>
                  </div>

                  {containerTreePaths.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-[#7a847e]">Nested Containers:</span>
                      {containerTreePaths.map((entry, idx) => {
                        const isOpen = activeContainer === entry.item;
                        const cnt = entry.item.contents?.length ?? 0;
                        const pathLabel = entry.breadcrumbLabels.join(' › ');
                        return (
                          <button
                            key={`${entry.item.id}-${idx}`}
                            type="button"
                            onClick={() => {
                              setContainerSourceRoot(entry.rootLabel);
                              setContainerStack(entry.path);
                              setSelectedItem(entry.item);
                            }}
                            title={`Open ${pathLabel}`}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
                              isOpen
                                ? 'border-purple-500 bg-purple-600 text-white'
                                : 'border-purple-300/60 dark:border-purple-500/35 bg-purple-50 dark:bg-purple-500/15 text-purple-800 dark:text-purple-200 hover:border-purple-400'
                            }`}
                          >
                            <PackageOpen className="h-3 w-3 shrink-0" />
                            <span className="truncate max-w-[230px]">{pathLabel}</span>
                            <span className="font-mono opacity-80">({cnt})</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Selected / Hover Quick Inspection Strip (fixed height prevents inventory jitter) */}
                <div className="rounded-xl border border-[#2b3430] bg-[#141918] px-3.5 h-[68px] flex items-center justify-between gap-3 overflow-hidden text-[#eef2f0]">
                  {activeInspectItem ? (
                    <>
                      <div className="flex items-center gap-3 min-w-0 shrink-0 max-w-[55%]">
                        <div className="h-9 w-9 shrink-0 rounded-md mc-gui-slot flex items-center justify-center">
                          <MinecraftItemSprite
                            itemId={activeInspectItem.id}
                            name={activeInspectItem.name}
                            enchanted={Boolean(activeInspectItem.enchantments?.length)}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`text-sm font-bold truncate leading-tight ${
                                activeInspectItem.custom_name ? 'italic' : ''
                              }`}
                            >
                              {activeInspectItem.name}
                            </span>
                            {activeInspectItem.count > 1 && (
                              <span className="shrink-0 rounded bg-[#25302c] px-1.5 py-0.5 text-[11px] font-mono font-bold text-teal-300 leading-none">
                                x{activeInspectItem.count}
                              </span>
                            )}
                            {isBundleItem(activeInspectItem.id) && (
                              <span className="shrink-0 rounded bg-[#5577ff]/25 border border-[#5577ff]/40 px-1.5 py-0.5 text-[10px] font-bold text-[#9bb3ff] leading-none">
                                {calcBundleFullness(activeInspectItem.contents).usedWeight} / 64 weight
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] font-mono text-[#8da096] truncate leading-tight">
                            {activeInspectItem.id}
                            {(() => {
                              const maxD =
                                activeInspectItem.max_damage ?? getDefaultMaxDamage(activeInspectItem.id);
                              if (!maxD) return '';
                              const rem = Math.max(0, maxD - (activeInspectItem.damage ?? 0));
                              return ` · Durability: ${rem} / ${maxD}`;
                            })()}
                          </div>
                        </div>
                      </div>
                      {activeInspectItem.enchantments && activeInspectItem.enchantments.length > 0 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 py-0.5">
                          {activeInspectItem.enchantments.map((ench) => (
                            <span
                              key={ench}
                              className="shrink-0 whitespace-nowrap px-2 py-0.5 rounded-md text-[11px] font-semibold bg-purple-500/25 border border-purple-400/30 text-purple-200 leading-snug"
                            >
                              {formatEnchantmentRoman(ench)}
                            </span>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <span className="text-xs text-[#8da096] line-clamp-2">
                      Hover any slot for Minecraft tooltip &amp; enchantments. Click any Shulker Box or Bundle (even nested inside Ender Chest) to open it.
                    </span>
                  )}
                </div>

                {/* Deep Recursive Container Inspector */}
                {activeContainer && (
                  <NestedContainerPanel
                    sourceRoot={containerSourceRoot}
                    containerStack={containerStack}
                    selectedItem={selectedItem}
                    itemSearch={itemSearch}
                    onNavigateDepth={(depthIdx) => {
                      setContainerStack((prev) => prev.slice(0, depthIdx + 1));
                    }}
                    onClose={() => {
                      setContainerSourceRoot(null);
                      setContainerStack([]);
                    }}
                    onSelectItem={(clicked) =>
                      handleSelectSlot(clicked, containerSourceRoot ?? 'Inventory', true)
                    }
                    onHoverStart={handleHoverStart}
                    onHoverMove={handleHoverMove}
                    onHoverEnd={handleHoverEnd}
                  />
                )}

                {/* Classic Minecraft #C6C6C6 / #8B8B8B Inventory & Ender Chest Panels */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* Player Armor + 9x3 Inventory + 9x1 Hotbar */}
                  <div className="lg:col-span-7 mc-gui-panel rounded-sm p-3 sm:p-3.5 space-y-2.5 text-[#3b3b3b]">
                    <div className="flex items-center justify-between text-xs font-bold text-[#404040]">
                      <span>Inventory</span>
                      <span className="font-mono text-[11px]">{detail.inventory.length}/36 slots</span>
                    </div>

                    {/* Armor + Mini Head Preview + Offhand */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                      <div className="grid grid-cols-4 bg-[#555555] p-[1px]">
                        {armorSlots.slice(0, 4).map((slot) => (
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
                            onSelect={(clicked) => handleSelectSlot(clicked, 'Armor', false)}
                            onHoverStart={handleHoverStart}
                            onHoverMove={handleHoverMove}
                            onHoverEnd={handleHoverEnd}
                          />
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="h-[46px] w-[46px] bg-black border-2 border-[#373737] flex items-center justify-center overflow-hidden">
                          {headUrl ? (
                            <img
                              src={headUrl}
                              alt={detail.name}
                              style={{ imageRendering: 'pixelated' }}
                              className="h-9 w-9 object-contain"
                            />
                          ) : (
                            <span className="text-xs font-mono font-bold text-teal-400">
                              {detail.name.replace(/^\./, '').slice(0, 2).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="bg-[#555555] p-[1px]">
                          <SlotCell
                            item={armorSlots[4].item}
                            slotLabel="OFF"
                            dimmed={Boolean(
                              itemSearch.trim() &&
                                armorSlots[4].item &&
                                !itemMatchesSearch(armorSlots[4].item, itemSearch),
                            )}
                            highlighted={Boolean(
                              itemSearch.trim() &&
                                armorSlots[4].item &&
                                itemMatchesSearch(armorSlots[4].item, itemSearch),
                            )}
                            selected={selectedItem !== null && selectedItem === armorSlots[4].item}
                            onSelect={(clicked) => handleSelectSlot(clicked, 'Armor', false)}
                            onHoverStart={handleHoverStart}
                            onHoverMove={handleHoverMove}
                            onHoverEnd={handleHoverEnd}
                          />
                        </div>
                      </div>
                    </div>

                    {/* 9x3 Main Inventory (slots 9-35) */}
                    <div className="grid grid-cols-9 bg-[#555555] p-[1px]">
                      {renderSlotRange(invMap, 'Inventory', 9, 35)}
                    </div>

                    {/* 9x1 Hotbar (slots 0-8) */}
                    <div className="pt-1">
                      <div className="grid grid-cols-9 bg-[#555555] p-[1px]">
                        {renderSlotRange(invMap, 'Inventory', 0, 8, true)}
                      </div>
                    </div>
                  </div>

                  {/* Ender Chest (9x3 Classic Panel) */}
                  <div className="lg:col-span-5 mc-gui-ender-panel rounded-sm p-3 sm:p-3.5 space-y-2.5 text-[#3b3b3b]">
                    <div className="flex items-center justify-between text-xs font-bold text-[#404040]">
                      <span>Ender Chest</span>
                      <span className="font-mono text-[11px]">{detail.ender_chest.length}/27 used</span>
                    </div>
                    <div className="grid grid-cols-9 bg-[#555555] p-[1px]">
                      {renderSlotRange(enderMap, 'Ender Chest', 0, 26)}
                    </div>
                  </div>
                </div>

                <MinecraftTooltip item={hoveredItem} pos={cursorPos} advanced={advancedTooltips} />
              </div>
            )}

            {/* STATS VIEW */}
            {view === 'stats' && (
              <div
                key="view-stats"
                className={`space-y-4 ${
                  viewDir === 'next' ? 'mc-anim-tab-next' : viewDir === 'prev' ? 'mc-anim-tab-prev' : 'mc-anim-fade-up'
                }`}
              >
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
              <div
                key="view-advancements"
                className={
                  viewDir === 'next' ? 'mc-anim-tab-next' : viewDir === 'prev' ? 'mc-anim-tab-prev' : 'mc-anim-fade-up'
                }
              >
                <PlayerAdvancementsView advancements={detail.advancements} />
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
      data-swipe-ignore="true"
      style={
        modalDragY > 0
          ? { backgroundColor: `rgba(0, 0, 0, ${Math.max(0.15, 0.55 - modalDragY / 600).toFixed(3)})` }
          : undefined
      }
      className="mc-anim-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      {innerCard}
    </div>
  );
};

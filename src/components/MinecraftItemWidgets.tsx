import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, PackageOpen, X } from 'lucide-react';
import type { PlayerItem } from '../types/server';
import {
  MC_GLINT_TEXTURE_URL,
  calcBundleFullness,
  formatEnchantmentRoman,
  getDefaultMaxDamage,
  getItemBadge,
  getItemRarityColor,
  getItemTextureCandidates,
  getSpecialItemSvgKey,
  isBundleItem,
  isContainerItem,
  isCorsAssetUrl,
  isCurseEnchantment,
  itemMatchesSearch,
} from '../utils/playerFormat';

interface CachedSpriteEntry {
  url: string;
  corsSafe: boolean;
}

const RESOLVED_SPRITE_CACHE = new Map<string, CachedSpriteEntry>();

const SpecialEntitySvg: React.FC<{
  kind: 'chest' | 'ender_chest' | 'shield' | 'trident';
  sizeClass?: string;
}> = ({ kind, sizeClass = 'w-7 h-7 sm:w-8 sm:h-8' }) => {
  if (kind === 'chest' || kind === 'ender_chest') {
    const isEnder = kind === 'ender_chest';
    const base = isEnder ? '#1f3636' : '#9c6829';
    const trim = isEnder ? '#0f1c1c' : '#5e3c14';
    const latch = isEnder ? '#5eead4' : '#cbd5e1';
    return (
      <svg viewBox="0 0 16 16" className={sizeClass} shapeRendering="crispEdges">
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
      <svg viewBox="0 0 16 16" className={sizeClass} shapeRendering="crispEdges">
        <rect x="3" y="2" width="10" height="9" fill="#94a3b8" />
        <rect x="4" y="3" width="8" height="8" fill="#8b5a2b" />
        <rect x="5" y="11" width="6" height="2" fill="#94a3b8" />
        <rect x="7" y="13" width="2" height="2" fill="#94a3b8" />
        <rect x="6" y="4" width="4" height="6" fill="#a16a38" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className={sizeClass} shapeRendering="crispEdges">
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

export interface MinecraftItemSpriteProps {
  itemId: string;
  name?: string;
  enchanted?: boolean;
  sizeClass?: string;
  muted?: boolean;
}

export const MinecraftItemSprite: React.FC<MinecraftItemSpriteProps> = ({
  itemId,
  name,
  enchanted = false,
  sizeClass = 'w-7 h-7 sm:w-8 sm:h-8',
  muted = false,
}) => {
  const candidates = useMemo(() => getItemTextureCandidates(itemId), [itemId]);
  const cached = RESOLVED_SPRITE_CACHE.get(itemId);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [itemId]);

  const activeSrc = cached ? cached.url : candidates[idx];
  const corsSafe = cached ? cached.corsSafe : activeSrc ? isCorsAssetUrl(activeSrc) : false;

  if (activeSrc) {
    return (
      <span
        className={`relative inline-flex items-center justify-center shrink-0 pointer-events-none select-none ${sizeClass} ${
          muted ? 'opacity-45 grayscale' : ''
        }`}
      >
        <img
          src={activeSrc}
          alt={name ?? itemId}
          loading="lazy"
          decoding="async"
          draggable={false}
          crossOrigin={corsSafe ? 'anonymous' : undefined}
          onLoad={() => {
            if (!RESOLVED_SPRITE_CACHE.has(itemId)) {
              RESOLVED_SPRITE_CACHE.set(itemId, { url: activeSrc, corsSafe });
            }
          }}
          onError={() => {
            if (cached && RESOLVED_SPRITE_CACHE.get(itemId)?.url === activeSrc) {
              RESOLVED_SPRITE_CACHE.delete(itemId);
            }
            setIdx((prev) => prev + 1);
          }}
          style={{ imageRendering: 'pixelated' }}
          className={`w-full h-full object-contain ${
            enchanted && !corsSafe
              ? 'drop-shadow-[0_0_4px_rgba(192,132,252,0.9)]'
              : 'drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]'
          }`}
        />
        {enchanted && corsSafe && (
          <span
            aria-hidden="true"
            className="absolute inset-0 mc-glint-overlay"
            style={{
              backgroundImage: `url(${MC_GLINT_TEXTURE_URL})`,
              WebkitMaskImage: `url(${activeSrc})`,
              maskImage: `url(${activeSrc})`,
              WebkitMaskSize: 'contain',
              maskSize: 'contain',
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
              WebkitMaskPosition: 'center',
              maskPosition: 'center',
            }}
          />
        )}
      </span>
    );
  }

  const special = getSpecialItemSvgKey(itemId);
  if (special) {
    return (
      <span className={muted ? 'opacity-45 grayscale' : ''}>
        <SpecialEntitySvg kind={special} sizeClass={sizeClass} />
      </span>
    );
  }

  const badge = getItemBadge(itemId);
  return (
    <div className="flex flex-col items-center justify-center leading-none">
      <span className="text-sm sm:text-base">{badge.emoji}</span>
      <span className="mt-0.5 text-[8px] font-bold font-mono" style={{ color: badge.accent }}>
        {badge.short}
      </span>
    </div>
  );
};

export interface SlotCellProps {
  item: PlayerItem | null;
  slotLabel?: string;
  selected: boolean;
  dimmed?: boolean;
  highlighted?: boolean;
  onSelect: (item: PlayerItem | null) => void;
  onHoverStart?: (item: PlayerItem | null, e: React.MouseEvent<HTMLButtonElement>) => void;
  onHoverMove?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onHoverEnd?: () => void;
}

export const SlotCell: React.FC<SlotCellProps> = ({
  item,
  slotLabel,
  selected,
  dimmed = false,
  highlighted = false,
  onSelect,
  onHoverStart,
  onHoverMove,
  onHoverEnd,
}) => {
  const enchanted = Boolean(item?.enchantments && item.enchantments.length > 0);
  const nestedCount = item?.contents?.length ?? 0;
  const containerLike = isContainerItem(item);
  const bundleItem = item ? isBundleItem(item.id) : false;

  const dmgRatio = useMemo(() => {
    if (!item?.damage || item.damage <= 0) return null;
    const maxD =
      item.max_damage && item.max_damage > 0
        ? item.max_damage
        : getDefaultMaxDamage(item.id) ?? (item.damage > 400 ? 2031 : 407);
    return Math.max(0.04, Math.min(1, 1 - item.damage / maxD));
  }, [item]);

  const bundleRatio = useMemo(() => {
    if (!item || !bundleItem || !item.contents || item.contents.length === 0) return null;
    return calcBundleFullness(item.contents).ratio;
  }, [item, bundleItem]);

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      onMouseEnter={(e) => onHoverStart?.(item, e)}
      onMouseMove={(e) => onHoverMove?.(e)}
      onMouseLeave={() => onHoverEnd?.()}
      aria-label={item ? `${item.name}${item.count > 1 ? ` x${item.count}` : ''}` : slotLabel ?? 'Empty slot'}
      className={`mc-gui-slot relative aspect-square min-h-[38px] sm:min-h-[46px] flex items-center justify-center p-1 transition-transform select-none focus:outline-none ${
        dimmed ? 'opacity-30' : ''
      } ${
        selected
          ? 'ring-2 ring-inset ring-teal-400 brightness-110 z-10'
          : highlighted
            ? 'ring-2 ring-inset ring-amber-400 brightness-110 z-10'
            : ''
      }`}
    >
      {item ? (
        <>
          <MinecraftItemSprite itemId={item.id} name={item.name} enchanted={enchanted} />

          {containerLike && nestedCount > 0 && (
            <span
              className="absolute top-[2px] right-[2px] rounded-xs bg-[#5000ff]/85 px-1 py-[1px] text-[8px] font-extrabold font-mono text-white leading-none shadow-xs z-10"
              title="Contains nested items - click to inspect"
            >
              +{nestedCount}
            </span>
          )}

          {item.count > 1 && (
            <span className="mc-count-shadow absolute bottom-[2px] right-[3px] text-[11px] sm:text-xs font-extrabold font-mono text-white leading-none z-10">
              {item.count}
            </span>
          )}

          {dmgRatio !== null && (
            <span className="absolute bottom-[3px] left-[4px] right-[4px] h-[3px] bg-black z-10 overflow-hidden">
              <span
                className="block h-full"
                style={{
                  width: `${Math.round(dmgRatio * 100)}%`,
                  backgroundColor:
                    dmgRatio > 0.5 ? '#55FF55' : dmgRatio > 0.2 ? '#FFFF55' : '#FF5555',
                }}
              />
            </span>
          )}

          {dmgRatio === null && bundleRatio !== null && (
            <span className="absolute bottom-[3px] left-[4px] right-[4px] h-[3px] bg-black z-10 overflow-hidden">
              <span
                className="block h-full bg-[#5577FF]"
                style={{ width: `${Math.max(8, Math.round(bundleRatio * 100))}%` }}
              />
            </span>
          )}
        </>
      ) : (
        <span className="text-[8px] sm:text-[9px] font-bold font-mono text-[#4f4f4f] select-none">
          {slotLabel ?? ''}
        </span>
      )}
    </button>
  );
};

export interface MinecraftTooltipProps {
  item: PlayerItem | null;
  pos: { x: number; y: number } | null;
  advanced: boolean;
}

export const MinecraftTooltip: React.FC<MinecraftTooltipProps> = ({ item, pos, advanced }) => {
  const tipRef = useRef<HTMLDivElement | null>(null);
  const [tipSize, setTipSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  useLayoutEffect(() => {
    if (!item || !pos || !tipRef.current) return;
    const rect = tipRef.current.getBoundingClientRect();
    setTipSize((prev) =>
      Math.abs(prev.w - rect.width) > 1 || Math.abs(prev.h - rect.height) > 1
        ? { w: rect.width, h: rect.height }
        : prev,
    );
  }, [item, advanced, pos?.x, pos?.y]);

  if (!item || !pos || typeof document === 'undefined') return null;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const offsetX = 14;
  const offsetY = 12;
  const width = tipSize.w || 220;
  const height = tipSize.h || 84;
  const margin = 8;

  const fitsRight = pos.x + offsetX + width <= vw - margin;
  const left = fitsRight
    ? pos.x + offsetX
    : Math.max(margin, pos.x - width - offsetX);

  const rawTop = pos.y - offsetY;
  const top = Math.max(margin, Math.min(rawTop, vh - height - margin));

  const titleColor = getItemRarityColor(item);
  const maxDurability = item.max_damage ?? getDefaultMaxDamage(item.id);
  const isBundle = isBundleItem(item.id);
  const container = isContainerItem(item);
  const bundleStats = isBundle ? calcBundleFullness(item.contents) : null;
  const contentsPreview = item.contents?.slice(0, 5) ?? [];

  const tooltipNode = (
    <div
      ref={tipRef}
      role="tooltip"
      className="mc-tooltip-box mc-tooltip-shadow fixed pointer-events-none z-[120] max-w-[295px] rounded-[2px] px-2.5 py-2 font-mono text-xs leading-snug will-change-[left,top]"
      style={{ left, top }}
    >
      <div className="flex items-baseline gap-2">
        <span
          className={`font-bold ${item.custom_name ? 'italic' : ''}`}
          style={{ color: titleColor }}
        >
          {item.name}
        </span>
        {item.count > 1 && <span className="text-[11px] text-[#AAAAAA]">×{item.count}</span>}
      </div>

      {item.enchantments && item.enchantments.length > 0 && (
        <div className="mt-1 space-y-0.5">
          {item.enchantments.map((ench) => (
            <div
              key={ench}
              style={{ color: isCurseEnchantment(ench) ? '#FF5555' : '#AAAAAA' }}
            >
              {formatEnchantmentRoman(ench)}
            </div>
          ))}
        </div>
      )}

      {isBundle && bundleStats && (
        <div className="mt-1.5 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-[#AAAAAA]">
            <span>Fullness:</span>
            <span className="text-[#80A0FF]">{bundleStats.usedWeight} / 64</span>
          </div>
          <div className="h-[4px] bg-[#1a1a24] border border-[#3a3a50] overflow-hidden">
            <div
              className="h-full bg-[#5577FF]"
              style={{ width: `${Math.round(bundleStats.ratio * 100)}%` }}
            />
          </div>
        </div>
      )}

      {container && contentsPreview.length > 0 && (
        <div className="mt-1.5 space-y-0.5 text-[11px] text-[#AAAAAA]">
          {contentsPreview.map((sub, i) => (
            <div key={`${sub.id}-${i}`} className="flex items-center justify-between gap-2">
              <span className="truncate">
                {sub.name}
                {isContainerItem(sub) ? ` [${sub.contents?.length ?? 0}]` : ''}
              </span>
              <span className="shrink-0">x{sub.count}</span>
            </div>
          ))}
          {(item.contents?.length ?? 0) > contentsPreview.length && (
            <div className="italic text-[#888888]">
              and {(item.contents?.length ?? 0) - contentsPreview.length} more...
            </div>
          )}
        </div>
      )}

      {container && (
        <div className="mt-1.5 text-[10px] text-[#C084FC]">
          Click to open {isBundle ? 'bundle' : 'shulker box'}
        </div>
      )}

      {advanced && (
        <div className="mt-1.5 pt-1 border-t border-[#2d1a40] space-y-0.5 text-[11px]">
          {maxDurability !== null && (
            <div className="text-[#FFFFFF]">
              Durability: {Math.max(0, maxDurability - (item.damage ?? 0))} / {maxDurability}
            </div>
          )}
          <div className="text-[#6E6E6E] truncate">{item.id}</div>
        </div>
      )}
    </div>
  );

  return createPortal(tooltipNode, document.body);
};

interface NestedContainerPanelProps {
  sourceRoot: string | null;
  containerStack: PlayerItem[];
  selectedItem: PlayerItem | null;
  itemSearch: string;
  onNavigateDepth: (depthIndex: number) => void;
  onClose: () => void;
  onSelectItem: (item: PlayerItem | null) => void;
  onHoverStart: (item: PlayerItem | null, e: React.MouseEvent<HTMLButtonElement>) => void;
  onHoverMove: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onHoverEnd: () => void;
}

export const NestedContainerPanel: React.FC<NestedContainerPanelProps> = ({
  sourceRoot,
  containerStack,
  selectedItem,
  itemSearch,
  onNavigateDepth,
  onClose,
  onSelectItem,
  onHoverStart,
  onHoverMove,
  onHoverEnd,
}) => {
  const activeContainer = containerStack[containerStack.length - 1];
  if (!activeContainer) return null;

  const isBundle = isBundleItem(activeContainer.id);
  const bundleStats = isBundle ? calcBundleFullness(activeContainer.contents) : null;
  const qTrim = itemSearch.trim();

  return (
    <div className="mc-anim-pop mc-gui-panel rounded-sm p-3 sm:p-3.5 space-y-2.5 text-[#303030]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[#2b2b2b]">
          <PackageOpen className="h-4 w-4 text-[#5b21b6]" />
          {sourceRoot && (
            <>
              <button
                type="button"
                onClick={onClose}
                className="text-[#4a4a4a] hover:underline"
              >
                {sourceRoot}
              </button>
              <ChevronRight className="h-3.5 w-3.5 text-[#555555]" />
            </>
          )}
          {containerStack.map((crumb, idx) => (
            <React.Fragment key={`${crumb.id}-${crumb.slot}-${idx}`}>
              {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-[#555555]" />}
              <button
                type="button"
                onClick={() => onNavigateDepth(idx)}
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-black/10 ${
                  idx === containerStack.length - 1
                    ? 'bg-black/15 text-[#111111]'
                    : 'text-[#4c1d95]'
                }`}
              >
                <MinecraftItemSprite itemId={crumb.id} sizeClass="w-4 h-4" />
                <span>{crumb.name}</span>
              </button>
            </React.Fragment>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded bg-[#8b8b8b] px-2 py-0.5 text-[10px] font-mono font-bold text-white mc-count-shadow">
            {isBundle && bundleStats
              ? `Bundle · ${bundleStats.usedWeight}/64`
              : `Shulker · ${activeContainer.contents?.length ?? 0}/27`}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close container preview"
            className="mc-gui-slot px-2 py-0.5 text-[11px] font-bold text-[#1f1f1f] hover:brightness-110 inline-flex items-center gap-1"
          >
            <X className="h-3 w-3" />
            <span>Close</span>
          </button>
        </div>
      </div>

      {isBundle && bundleStats && (
        <div className="space-y-1">
          <div className="h-2 bg-[#373737] border border-[#1f1f1f] overflow-hidden">
            <div
              className="h-full bg-[#5577FF] transition-all"
              style={{ width: `${Math.round(bundleStats.ratio * 100)}%` }}
            />
          </div>
        </div>
      )}

      {(activeContainer.contents?.length ?? 0) === 0 ? (
        <div className="bg-[#8b8b8b] border border-[#555555] py-5 text-center text-xs font-bold text-white mc-count-shadow">
          This {isBundle ? 'bundle' : 'shulker box'} is empty.
        </div>
      ) : isBundle ? (
        <div className="grid grid-cols-6 sm:grid-cols-9 bg-[#555555] p-[1px]">
          {activeContainer.contents!.map((sub, bIdx) => {
            const matched = qTrim ? itemMatchesSearch(sub, qTrim) : true;
            return (
              <SlotCell
                key={`${sub.id}-${bIdx}`}
                item={sub}
                dimmed={Boolean(qTrim && !matched)}
                highlighted={Boolean(qTrim && matched)}
                selected={selectedItem === sub}
                onSelect={onSelectItem}
                onHoverStart={onHoverStart}
                onHoverMove={onHoverMove}
                onHoverEnd={onHoverEnd}
              />
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-9 bg-[#555555] p-[1px]">
          {(() => {
            const shMap = new Map<number, PlayerItem>();
            for (const sub of activeContainer.contents ?? []) {
              shMap.set(sub.slot, sub);
            }
            const cells: React.ReactNode[] = [];
            for (let s = 0; s <= 26; s += 1) {
              const sub = shMap.get(s) ?? null;
              const matched = qTrim ? Boolean(sub && itemMatchesSearch(sub, qTrim)) : true;
              cells.push(
                <SlotCell
                  key={s}
                  item={sub}
                  dimmed={Boolean(qTrim && sub && !matched)}
                  highlighted={Boolean(qTrim && matched)}
                  selected={selectedItem !== null && selectedItem === sub}
                  onSelect={onSelectItem}
                  onHoverStart={onHoverStart}
                  onHoverMove={onHoverMove}
                  onHoverEnd={onHoverEnd}
                />,
              );
            }
            return cells;
          })()}
        </div>
      )}
    </div>
  );
};

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  ExternalLink,
  Grid,
  Home,
  Layers,
  MapPin,
  Maximize2,
  Minus,
  Navigation,
  Plus,
  RefreshCw,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { ActionName, RadarPlayer, RadarResponse, Waypoint } from '../types/server';
import {
  buildChunkbaseUrl,
  buildWkdExplorerUrl,
  formatDimension,
  getPlayerHeadUrl,
} from '../utils/playerFormat';
import {
  getVisibleRegions,
  normalizeMapDimension,
  pickMapScaleBar,
  type MapDimension,
} from '../utils/worldTileMath';
import { renderSandboxRegionTile } from '../utils/mapTileCache';

interface WorldRadarSectionProps {
  radar: RadarResponse | null;
  loading: boolean;
  serverOnline: boolean;
  isViewer: boolean;
  mapMode?: 'real' | 'demo';
  onFetchMapTile?: (dim: string, rx: number, rz: number, rev: number) => Promise<Blob | null>;
  onRefresh: (syncLive: boolean) => void;
  onSaveWaypoint: (req: {
    action: 'add' | 'delete';
    name: string;
    dimension?: string;
    x?: number;
    y?: number;
    z?: number;
    color?: string;
  }) => Promise<void> | void;
  onAction: (action: ActionName, cmd?: string) => void;
}

const MIN_SPAN = 20;
const MAX_SPAN = 8192;
const DEFAULT_SPAN = 384;

const DIM_TABS: { id: MapDimension; label: string }[] = [
  { id: 'overworld', label: 'Overworld' },
  { id: 'the_nether', label: 'The Nether' },
  { id: 'the_end', label: 'The End' },
];

function clampSpan(v: number): number {
  return Math.max(MIN_SPAN, Math.min(MAX_SPAN, Math.round(v)));
}

type TileEntry =
  | { status: 'loading'; rev: number }
  | { status: 'ready'; rev: number; source: CanvasImageSource }
  | { status: 'missing'; rev: number };

export const WorldRadarSection: React.FC<WorldRadarSectionProps> = ({
  radar,
  loading,
  serverOnline,
  isViewer,
  mapMode = 'real',
  onFetchMapTile,
  onRefresh,
  onSaveWaypoint,
  onAction,
}) => {
  const [dimension, setDimension] = useState<MapDimension>('overworld');
  const [center, setCenter] = useState<{ x: number; z: number }>({ x: 0, z: 0 });
  const [halfSpan, setHalfSpan] = useState<number>(DEFAULT_SPAN);
  const [showGrid, setShowGrid] = useState(true);
  const [showRegionBorders, setShowRegionBorders] = useState(true);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [selectedWpName, setSelectedWpName] = useState<string | null>(null);
  const [hoverBlock, setHoverBlock] = useState<{ x: number; z: number } | null>(null);

  const [showAddWaypoint, setShowAddWaypoint] = useState(false);
  const [wpName, setWpName] = useState('');
  const [wpX, setWpX] = useState('0');
  const [wpY, setWpY] = useState('64');
  const [wpZ, setWpZ] = useState('0');
  const [savingWp, setSavingWp] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const tileCacheRef = useRef<Map<string, TileEntry>>(new Map());
  const [tileRevTick, setTileRevTick] = useState(0);

  const headCacheRef = useRef<Map<string, HTMLImageElement | 'loading' | 'failed'>>(new Map());
  const [headRev, setHeadRev] = useState(0);
  const [canvasSize, setCanvasSize] = useState<{ w: number; h: number }>({ w: 720, h: 490 });

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const panOriginRef = useRef<{
    px: number;
    py: number;
    cx: number;
    cz: number;
    moved: boolean;
  } | null>(null);
  const pinchDistRef = useRef<number | null>(null);
  const didAutoFocusRef = useRef(false);
  const centerRef = useRef(center);
  centerRef.current = center;

  const hasValidSeed = Boolean(radar?.seed && /^-?\d+$/.test(radar.seed.trim()));
  const allPlayers = useMemo(() => radar?.players ?? [], [radar?.players]);
  const dimPlayers = useMemo(
    () => allPlayers.filter((p) => normalizeMapDimension(p.dimension) === dimension),
    [allPlayers, dimension],
  );
  const dimWaypoints = useMemo(
    () => (radar?.waypoints ?? []).filter((w) => normalizeMapDimension(w.dimension) === dimension),
    [radar?.waypoints, dimension],
  );
  const dimRegions = useMemo<[number, number][]>(() => {
    const raw = radar?.regions?.[dimension];
    return Array.isArray(raw) ? raw : [];
  }, [radar?.regions, dimension]);
  const dimRegionRevs = useMemo<Record<string, number>>(
    () => radar?.region_revs?.[dimension] ?? {},
    [radar?.region_revs, dimension],
  );

  const selectedPlayer: RadarPlayer | null = useMemo(() => {
    if (!selectedName) return null;
    return (
      allPlayers.find((p) => p.name.toLowerCase() === selectedName.toLowerCase()) ?? null
    );
  }, [allPlayers, selectedName]);

  const selectedWaypoint: Waypoint | null = useMemo(() => {
    if (!selectedWpName) return null;
    return (
      dimWaypoints.find((w) => w.name.toLowerCase() === selectedWpName.toLowerCase()) ?? null
    );
  }, [dimWaypoints, selectedWpName]);

  const halfSpanZ = halfSpan * (canvasSize.h / Math.max(1, canvasSize.w));
  const visibleRegions = useMemo(() => {
    if (mapMode === 'real' && dimRegions.length === 0) {
      return [];
    }
    return getVisibleRegions(
      center.x,
      center.z,
      halfSpan,
      halfSpanZ,
      dimRegions.length > 0 ? dimRegions : undefined,
    );
  }, [center.x, center.z, halfSpan, halfSpanZ, dimRegions, mapMode]);

  const readyTileCount = useMemo(() => {
    let n = 0;
    for (const { rx, rz } of visibleRegions) {
      if (tileCacheRef.current.get(`${dimension}/${rx}/${rz}`)?.status === 'ready') n += 1;
    }
    return n;
  }, [visibleRegions, dimension, tileRevTick]);

  const failedTileCount = useMemo(() => {
    let n = 0;
    for (const { rx, rz } of visibleRegions) {
      if (tileCacheRef.current.get(`${dimension}/${rx}/${rz}`)?.status === 'missing') n += 1;
    }
    return n;
  }, [visibleRegions, dimension, tileRevTick]);

  const scaleBar = useMemo(
    () => pickMapScaleBar(canvasSize.w, halfSpan),
    [canvasSize.w, halfSpan],
  );

  // Stream / cache visible 512x512 Anvil `.mca` PNG satellite tiles
  useEffect(() => {
    let active = true;
    const loadVisible = async () => {
      for (const { rx, rz } of visibleRegions) {
        if (!active) return;
        const rev = dimRegionRevs[`${rx},${rz}`] ?? 0;
        const k = `${dimension}/${rx}/${rz}`;
        const cur = tileCacheRef.current.get(k);

        if (mapMode === 'demo') {
          if (cur?.status === 'ready') continue;
          const tileCanvas = renderSandboxRegionTile(dimension, rx, rz);
          tileCacheRef.current.set(k, { status: 'ready', rev: 1, source: tileCanvas });
          setTileRevTick((t) => t + 1);
          continue;
        }

        if (!onFetchMapTile) continue;
        if (cur && (cur.status === 'loading' || (cur.status === 'ready' && (rev === 0 || cur.rev >= rev)) || (cur.status === 'missing' && cur.rev >= rev))) {
          continue;
        }

        tileCacheRef.current.set(k, { status: 'loading', rev });
        onFetchMapTile(dimension, rx, rz, rev)
          .then(async (blob) => {
            if (!active) return;
            if (!blob) {
              tileCacheRef.current.set(k, { status: 'missing', rev });
              setTileRevTick((t) => t + 1);
              return;
            }
            let src: CanvasImageSource;
            if (typeof createImageBitmap === 'function') {
              src = await createImageBitmap(blob);
            } else {
              const url = URL.createObjectURL(blob);
              src = await new Promise<HTMLImageElement>((resolve, reject) => {
                const im = new Image();
                im.onload = () => {
                  URL.revokeObjectURL(url);
                  resolve(im);
                };
                im.onerror = (err) => {
                  URL.revokeObjectURL(url);
                  reject(err);
                };
                im.src = url;
              });
            }
            if (!active) return;
            tileCacheRef.current.set(k, { status: 'ready', rev, source: src });
            setTileRevTick((t) => t + 1);
          })
          .catch(() => {
            if (!active) return;
            tileCacheRef.current.set(k, { status: 'missing', rev });
            setTileRevTick((t) => t + 1);
          });
      }
    };
    loadVisible();
    return () => {
      active = false;
    };
  }, [visibleRegions, dimension, dimRegionRevs, mapMode, onFetchMapTile]);

  // Preload player avatar heads for pins
  useEffect(() => {
    for (const p of dimPlayers) {
      const key = `${p.uuid}:${p.name}`;
      if (headCacheRef.current.has(key)) continue;
      const headUrl = getPlayerHeadUrl(p.name, Boolean(p.bedrock));
      if (!headUrl) {
        headCacheRef.current.set(key, 'failed');
        continue;
      }
      headCacheRef.current.set(key, 'loading');
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        headCacheRef.current.set(key, img);
        setHeadRev((r) => r + 1);
      };
      img.onerror = () => {
        headCacheRef.current.set(key, 'failed');
      };
      img.src = headUrl;
    }
  }, [dimPlayers]);

  // Match canvas backing to viewport size
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 120 || rect.height < 120) return;
      setCanvasSize({ w: Math.round(rect.width), h: Math.round(rect.height) });
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Auto-focus active player cleanly on first radar load
  useEffect(() => {
    if (didAutoFocusRef.current || allPlayers.length === 0) return;
    didAutoFocusRef.current = true;
    const target = allPlayers.find((p) => p.online) ?? allPlayers[0];
    setDimension(normalizeMapDimension(target.dimension));
    setCenter({ x: Math.round(target.x), z: Math.round(target.z) });
    setSelectedName(target.name);
    setHalfSpan(280);
  }, [allPlayers]);

  const fitAllInDimension = useCallback(() => {
    const pts = [
      ...dimPlayers.map((p) => ({ x: p.x, z: p.z })),
      ...dimWaypoints.map((w) => ({ x: w.x, z: w.z })),
    ];
    if (pts.length === 0) {
      setCenter({ x: 0, z: 0 });
      setHalfSpan(DEFAULT_SPAN);
      return;
    }
    let minX = pts[0].x;
    let maxX = pts[0].x;
    let minZ = pts[0].z;
    let maxZ = pts[0].z;
    for (const pt of pts) {
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.z < minZ) minZ = pt.z;
      if (pt.z > maxZ) maxZ = pt.z;
    }
    setCenter({ x: Math.round((minX + maxX) / 2), z: Math.round((minZ + maxZ) / 2) });
    setHalfSpan(clampSpan(Math.max(Math.abs(maxX - minX) * 0.68, Math.abs(maxZ - minZ) * 0.68, 160)));
  }, [dimPlayers, dimWaypoints]);

  const focusPlayer = (p: RadarPlayer, zoomSpan = 96) => {
    setDimension(normalizeMapDimension(p.dimension));
    setCenter({ x: Math.round(p.x), z: Math.round(p.z) });
    setHalfSpan((prev) => Math.max(MIN_SPAN, Math.min(prev, zoomSpan)));
    setSelectedName(p.name);
    setSelectedWpName(null);
    setWpX(String(Math.round(p.x)));
    setWpY(String(Math.round(p.y)));
    setWpZ(String(Math.round(p.z)));
  };

  // Smooth cursor-anchored wheel zoom (non-passive listener)
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const factor = e.deltaY < 0 ? 0.78 : 1.28;
      const curCenter = centerRef.current;
      setHalfSpan((prevSpan) => {
        const nextSpan = clampSpan(prevSpan * factor);
        if (rect.width > 0 && rect.height > 0 && nextSpan !== prevSpan) {
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const nz = (e.clientY - rect.top) / rect.height - 0.5;
          const aspect = rect.height / rect.width;
          const wx = curCenter.x + nx * 2 * prevSpan;
          const wz = curCenter.z + nz * 2 * prevSpan * aspect;
          setCenter({
            x: Math.round(wx - nx * 2 * nextSpan),
            z: Math.round(wz - nz * 2 * nextSpan * aspect),
          });
        }
        return nextSpan;
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // Main Canvas Compositor: Dark Topo Base -> Real Anvil 512x512 PNG Tiles -> Chunk/Region Grid -> Spawn -> Waypoints -> Players
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = canvasSize.w;
    const H = canvasSize.h;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Crisp obsidian cartographic backdrop for unexplored frontier
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, dimension === 'the_nether' ? '#160b0b' : dimension === 'the_end' ? '#0d0914' : '#080e0c');
    bgGrad.addColorStop(1, dimension === 'the_nether' ? '#100707' : dimension === 'the_end' ? '#07050c' : '#0b1311');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const viewHalfZ = halfSpan * (H / W);
    const leftX = center.x - halfSpan;
    const topZ = center.z - viewHalfZ;
    const toPxX = (wx: number) => ((wx - leftX) / (halfSpan * 2)) * W;
    const toPxZ = (wz: number) => ((wz - topZ) / (viewHalfZ * 2)) * H;

    // 2. Subtle frontier grid behind tiles (16b when zoomed close, 512b region grid far out)
    if (showGrid) {
      const step = halfSpan <= 160 ? 16 : halfSpan <= 1400 ? 256 : 512;
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.beginPath();
      for (let x = Math.floor(leftX / step) * step; x <= center.x + halfSpan; x += step) {
        const px = Math.round(toPxX(x)) + 0.5;
        ctx.moveTo(px, 0);
        ctx.lineTo(px, H);
      }
      for (let z = Math.floor(topZ / step) * step; z <= center.z + viewHalfZ; z += step) {
        const pz = Math.round(toPxZ(z)) + 0.5;
        ctx.moveTo(0, pz);
        ctx.lineTo(W, pz);
      }
      ctx.stroke();
    }

    // 3. Draw real 512x512 Anvil `.mca` terrain PNG tiles (pixel-sharp close up, smooth far out!)
    ctx.imageSmoothingEnabled = halfSpan > 180;
    for (const { rx, rz } of visibleRegions) {
      const x0 = toPxX(rx * 512);
      const z0 = toPxZ(rz * 512);
      const x1 = toPxX((rx + 1) * 512);
      const z1 = toPxZ((rz + 1) * 512);
      const rw = x1 - x0;
      const rh = z1 - z0;
      const entry = tileCacheRef.current.get(`${dimension}/${rx}/${rz}`);

      if (entry?.status === 'ready') {
        ctx.drawImage(entry.source, x0, z0, rw, rh);
      } else if (entry?.status === 'loading') {
        ctx.fillStyle = 'rgba(20, 184, 166, 0.08)';
        ctx.fillRect(x0, z0, rw, rh);
        if (rw >= 64) {
          ctx.font = '600 10px ui-monospace, monospace';
          ctx.fillStyle = 'rgba(94, 234, 212, 0.7)';
          ctx.fillText(`Rendering r.${rx}.${rz}...`, x0 + 8, z0 + 18);
        }
      }

      if (showRegionBorders) {
        ctx.strokeStyle =
          entry?.status === 'ready' ? 'rgba(94, 234, 212, 0.22)' : 'rgba(94, 234, 212, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(x0) + 0.5, Math.round(z0) + 0.5, Math.max(1, Math.round(rw) - 1), Math.max(1, Math.round(rh) - 1));
      }
    }

    // 4. Chunk grid overlay ON TOP of terrain when zoomed closely into base building (`halfSpan <= 140`)
    if (showGrid && halfSpan <= 140) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      for (let x = Math.floor(leftX / 16) * 16; x <= center.x + halfSpan; x += 16) {
        const px = Math.round(toPxX(x)) + 0.5;
        ctx.moveTo(px, 0);
        ctx.lineTo(px, H);
      }
      for (let z = Math.floor(topZ / 16) * 16; z <= center.z + viewHalfZ; z += 16) {
        const pz = Math.round(toPxZ(z)) + 0.5;
        ctx.moveTo(0, pz);
        ctx.lineTo(W, pz);
      }
      ctx.stroke();
    }

    // 5. World Spawn (0, 0) crosshair
    const sx = toPxX(0);
    const sz = toPxZ(0);
    if (sx >= -30 && sx <= W + 30 && sz >= -30 && sz <= H + 30) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx - 8, sz);
      ctx.lineTo(sx + 8, sz);
      ctx.moveTo(sx, sz - 8);
      ctx.lineTo(sx, sz + 8);
      ctx.stroke();
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.fillStyle = 'rgba(9, 14, 12, 0.85)';
      ctx.fillRect(sx + 7, sz - 16, 44, 15);
      ctx.fillStyle = '#e2f0ea';
      ctx.fillText('Spawn', sx + 10, sz - 5);
    }

    // 6. Saved Waypoints
    for (const wp of dimWaypoints) {
      const px = toPxX(wp.x);
      const pz = toPxZ(wp.z);
      if (px < -40 || px > W + 40 || pz < -40 || pz > H + 40) continue;
      const isSel = selectedWpName?.toLowerCase() === wp.name.toLowerCase();
      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = wp.color || '#f59e0b';
      ctx.strokeStyle = isSel ? '#ffffff' : '#0b0e0d';
      ctx.lineWidth = isSel ? 2.5 : 1.5;
      ctx.fillRect(-6, -6, 12, 12);
      ctx.strokeRect(-6, -6, 12, 12);
      ctx.restore();

      ctx.font = '700 10.5px system-ui, sans-serif';
      const tw = ctx.measureText(wp.name).width;
      ctx.fillStyle = 'rgba(9, 14, 12, 0.88)';
      ctx.fillRect(px - tw / 2 - 5, pz + 9, tw + 10, 15);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(wp.name, px - tw / 2, pz + 20);
    }

    // 7. Player Avatar Markers
    for (const p of dimPlayers) {
      const px = toPxX(p.x);
      const pz = toPxZ(p.z);
      if (px < -45 || px > W + 45 || pz < -45 || pz > H + 45) continue;
      const isSel = selectedName?.toLowerCase() === p.name.toLowerCase();
      const rad = isSel ? 13 : 11;

      if (p.online) {
        ctx.beginPath();
        ctx.arc(px, pz, rad + 6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.3)';
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(px, pz, rad + 2, 0, Math.PI * 2);
      ctx.fillStyle = isSel ? '#f59e0b' : p.online ? '#10b981' : '#64748b';
      ctx.fill();

      const head = headCacheRef.current.get(`${p.uuid}:${p.name}`);
      if (head instanceof HTMLImageElement) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, pz, rad, 0, Math.PI * 2);
        ctx.clip();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(head, px - rad, pz - rad, rad * 2, rad * 2);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(px, pz, rad, 0, Math.PI * 2);
        ctx.fillStyle = '#141b18';
        ctx.fill();
        ctx.font = '700 11px system-ui, sans-serif';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(p.name.replace(/^\./, '').charAt(0).toUpperCase() || '?', px - 4, pz + 4);
      }

      const tag = `${p.name} (${Math.round(p.x)},${Math.round(p.z)})`;
      ctx.font = '700 10.5px ui-monospace, monospace';
      const tw = ctx.measureText(tag).width;
      const boxX = Math.max(4, Math.min(W - tw - 14, px - tw / 2 - 5));
      const boxY = Math.max(4, pz - rad - 23);
      ctx.fillStyle = isSel ? 'rgba(15, 23, 42, 0.96)' : 'rgba(9, 14, 12, 0.88)';
      ctx.strokeStyle = isSel ? '#f59e0b' : p.online ? '#10b981' : 'rgba(148, 163, 184, 0.5)';
      ctx.lineWidth = 1;
      ctx.fillRect(boxX, boxY, tw + 10, 16);
      ctx.strokeRect(boxX + 0.5, boxY + 0.5, tw + 9, 15);
      ctx.fillStyle = p.online ? '#ecfdf5' : '#e2e8f0';
      ctx.fillText(tag, boxX + 5, boxY + 11.5);
    }
  }, [
    canvasSize,
    center,
    halfSpan,
    dimension,
    visibleRegions,
    showGrid,
    showRegionBorders,
    dimWaypoints,
    dimPlayers,
    selectedName,
    selectedWpName,
    headRev,
    tileRevTick,
  ]);

  const clientToWorld = (clientX: number, clientY: number): { x: number; z: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const aspect = rect.height / rect.width;
    const nx = (clientX - rect.left) / rect.width - 0.5;
    const nz = (clientY - rect.top) / rect.height - 0.5;
    return {
      x: Math.round(center.x + nx * 2 * halfSpan),
      z: Math.round(center.z + nz * 2 * halfSpan * aspect),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 1) {
      panOriginRef.current = {
        px: e.clientX,
        py: e.clientY,
        cx: center.x,
        cz: center.z,
        moved: false,
      };
      pinchDistRef.current = null;
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      pinchDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      panOriginRef.current = null;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const hovered = clientToWorld(e.clientX, e.clientY);
    if (hovered) setHoverBlock(hovered);

    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;

    if (pointersRef.current.size === 2 && pinchDistRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (dist > 10) {
        const ratio = pinchDistRef.current / dist;
        pinchDistRef.current = dist;
        setHalfSpan((prev) => clampSpan(prev * ratio));
      }
      return;
    }

    const origin = panOriginRef.current;
    if (origin && pointersRef.current.size === 1) {
      const dx = e.clientX - origin.px;
      const dy = e.clientY - origin.py;
      if (Math.hypot(dx, dy) > 4) origin.moved = true;
      const blocksPerPx = (halfSpan * 2) / rect.width;
      setCenter({
        x: Math.round(origin.cx - dx * blocksPerPx),
        z: Math.round(origin.cz - dy * blocksPerPx),
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasClick =
      pointersRef.current.size === 1 &&
      panOriginRef.current !== null &&
      !panOriginRef.current.moved;
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchDistRef.current = null;
    if (pointersRef.current.size === 0) panOriginRef.current = null;

    if (!wasClick) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const vHalfZ = halfSpan * (rect.height / rect.width);

    for (const p of dimPlayers) {
      const px = ((p.x - (center.x - halfSpan)) / (halfSpan * 2)) * rect.width;
      const pz = ((p.z - (center.z - vHalfZ)) / (vHalfZ * 2)) * rect.height;
      if (Math.hypot(clickX - px, clickY - pz) <= 24) {
        focusPlayer(p);
        return;
      }
    }
    for (const wp of dimWaypoints) {
      const px = ((wp.x - (center.x - halfSpan)) / (halfSpan * 2)) * rect.width;
      const pz = ((wp.z - (center.z - vHalfZ)) / (vHalfZ * 2)) * rect.height;
      if (Math.hypot(clickX - px, clickY - pz) <= 20) {
        setSelectedWpName(wp.name);
        setSelectedName(null);
        setCenter({ x: Math.round(wp.x), z: Math.round(wp.z) });
        return;
      }
    }
  };

  const mapUrlOpts = useMemo(
    () => ({
      seed: radar?.seed,
      dimension,
      x: selectedPlayer ? selectedPlayer.x : center.x,
      y: selectedPlayer ? selectedPlayer.y : 64,
      z: selectedPlayer ? selectedPlayer.z : center.z,
      zoom: Math.max(0.0625, Math.min(8, Number((320 / halfSpan).toFixed(3)))),
      pinSelected: Boolean(selectedPlayer),
    }),
    [radar?.seed, dimension, selectedPlayer, center.x, center.z, halfSpan],
  );
  const wkdUrl = useMemo(() => buildWkdExplorerUrl(mapUrlOpts), [mapUrlOpts]);
  const chunkbaseUrl = useMemo(() => buildChunkbaseUrl(mapUrlOpts), [mapUrlOpts]);

  const handleAddWaypoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wpName.trim()) return;
    setSavingWp(true);
    try {
      await onSaveWaypoint({
        action: 'add',
        name: wpName.trim(),
        dimension,
        x: Number(wpX) || 0,
        y: Number(wpY) || 64,
        z: Number(wpZ) || 0,
        color: '#f59e0b',
      });
      setWpName('');
      setShowAddWaypoint(false);
    } finally {
      setSavingWp(false);
    }
  };

  const coordCursor = hoverBlock ?? center;
  const cxCur = Math.floor(coordCursor.x / 16);
  const czCur = Math.floor(coordCursor.z / 16);
  const rxCur = Math.floor(coordCursor.x / 512);
  const rzCur = Math.floor(coordCursor.z / 512);

  return (
    <div className="space-y-3">
      {/* Header Toolbar */}
      <div className="rounded-2xl border border-[#e2e5df] dark:border-[#232c28] bg-white dark:bg-[#151b19] p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 mr-1">
            <Compass className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            <h2 className="text-sm font-bold text-[#141816] dark:text-[#eef2f0]">World Map</h2>
          </div>
          <div className="inline-flex rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#0f1412] p-0.5">
            {DIM_TABS.map((dt) => {
              const cnt = allPlayers.filter(
                (p) => normalizeMapDimension(p.dimension) === dt.id,
              ).length;
              return (
                <button
                  key={dt.id}
                  type="button"
                  onClick={() => setDimension(dt.id)}
                  className={`min-h-[30px] rounded-lg px-2.5 py-1 text-[11px] font-bold active:scale-95 transition-all duration-150 mc-spring-transition ${
                    dimension === dt.id
                      ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-[#0b0e0d]'
                      : 'text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white'
                  }`}
                >
                  {dt.label} ({cnt})
                </button>
              );
            })}
          </div>

          <span className="hidden sm:inline-flex items-center rounded-lg border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#0f1412] px-2 py-1 text-[11px] font-mono text-[#525c57] dark:text-[#94a39c]">
            Seed: {hasValidSeed ? radar?.seed : 'Pending'}
          </span>
          {!hasValidSeed && serverOnline && !isViewer && (
            <button
              type="button"
              onClick={() => onAction('cmd', 'seed')}
              className="rounded-lg border border-amber-500/40 bg-amber-50 dark:bg-amber-500/15 px-2 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-300"
            >
              Fetch Seed
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            title="Toggle coordinate / chunk grid"
            className={`min-h-[32px] inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition-colors ${
              showGrid
                ? 'border-teal-600/40 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300'
                : 'border-[#e2e5df] dark:border-[#232c28] text-[#525c57] dark:text-[#94a39c]'
            }`}
          >
            <Grid className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setShowRegionBorders((v) => !v)}
            title="Toggle explored .mca region frames"
            className={`min-h-[32px] inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition-colors ${
              showRegionBorders
                ? 'border-teal-600/40 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300'
                : 'border-[#e2e5df] dark:border-[#232c28] text-[#525c57] dark:text-[#94a39c]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Regions ({dimRegions.length})</span>
          </button>
          <a
            href={chunkbaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[32px] inline-flex items-center gap-1 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-2.5 py-1 text-[11px] font-bold text-[#141816] dark:text-[#eef2f0] hover:bg-[#e8ebe5]"
          >
            <ExternalLink className="h-3 w-3" />
            <span>Chunkbase</span>
          </a>
          <a
            href={wkdUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[32px] inline-flex items-center gap-1 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-2.5 py-1 text-[11px] font-bold text-[#141816] dark:text-[#eef2f0] hover:bg-[#e8ebe5]"
          >
            <ExternalLink className="h-3 w-3" />
            <span>WKD</span>
          </a>
          <button
            type="button"
            onClick={() => {
              tileCacheRef.current.clear();
              setTileRevTick((t) => t + 1);
              onRefresh(true);
            }}
            disabled={loading}
            className="min-h-[32px] inline-flex items-center gap-1 rounded-xl border border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 px-2.5 py-1 text-[11px] font-bold text-teal-800 dark:text-teal-300 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* True 1:1 Anvil .mca Satellite World Map */}
      <div
        ref={wrapRef}
        data-swipe-ignore="true"
        className="relative w-full h-[400px] sm:h-[520px] rounded-2xl border border-[#e2e5df] dark:border-[#232c28] bg-[#080e0c] overflow-hidden shadow-xs"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => setHoverBlock(null)}
          className="block w-full h-full cursor-grab active:cursor-grabbing touch-none select-none"
        />

        {/* Top-Left Live Block, Chunk & Region Coordinate HUD */}
        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <div className="rounded-xl bg-[#0b0e0d]/85 backdrop-blur-xs border border-white/15 px-2.5 py-1 text-[11px] font-mono text-white">
            <span className="font-bold text-teal-300">
              X {coordCursor.x}, Z {coordCursor.z}
            </span>
            <span className="mx-1.5 text-white/35">·</span>
            <span className="text-white/80">
              Chunk ({cxCur}, {czCur})
            </span>
            <span className="hidden sm:inline text-white/60">
              {' '}
              · r.{rxCur}.{rzCur}
            </span>
          </div>
          <div className="rounded-xl bg-[#0b0e0d]/85 backdrop-blur-xs border border-white/15 px-2.5 py-1 text-[10.5px] font-mono text-white/90 flex items-center gap-2">
            <span>{scaleBar.label}</span>
            <span
              className="inline-block h-1.5 border-x border-b border-teal-300"
              style={{ width: `${Math.max(24, Math.min(120, scaleBar.px))}px` }}
            />
          </div>
          {visibleRegions.length > 0 && (
            <div className="rounded-xl bg-[#0b0e0d]/85 backdrop-blur-xs border border-white/15 px-2 py-1 text-[10.5px] font-mono text-emerald-300">
              {readyTileCount}/{visibleRegions.length} tiles
            </div>
          )}
        </div>

        {/* Clear Diagnostics when no .mca tiles are loaded yet on Live Server */}
        {mapMode === 'real' && (dimRegions.length === 0 || (readyTileCount === 0 && failedTileCount === visibleRegions.length && visibleRegions.length > 0)) && !loading && (
          <div className="pointer-events-none absolute top-14 left-3 max-w-sm rounded-xl border border-amber-500/40 bg-[#0b0e0d]/90 px-3 py-2 text-[11px] text-amber-200 shadow-lg">
            {dimRegions.length === 0
              ? `No explored .mca regions reported for ${formatDimension(dimension)} yet. Upload & run the latest UI_Minecraft_Server_Launcher.ipynb in Colab, then click Sync.`
              : 'Map tiles returned 404 from Colab — re-upload & restart UI_Minecraft_Server_Launcher.ipynb on Colab, then click Sync.'}
          </div>
        )}

        {/* Bottom-Right Zoom & Navigation Controls */}
        <div className="absolute bottom-3 right-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => setHalfSpan((s) => clampSpan(s * 0.56))}
            disabled={halfSpan <= MIN_SPAN}
            aria-label="Zoom in"
            title="Zoom In (to 1:1 block & chunk detail)"
            className="h-9 w-9 flex items-center justify-center rounded-xl bg-[#0b0e0d]/85 border border-white/20 text-white hover:bg-[#141816] active:scale-90 transition-all duration-150 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setHalfSpan((s) => clampSpan(s * 1.75))}
            disabled={halfSpan >= MAX_SPAN}
            aria-label="Zoom out"
            title="Zoom Out (world view)"
            className="h-9 w-9 flex items-center justify-center rounded-xl bg-[#0b0e0d]/85 border border-white/20 text-white hover:bg-[#141816] active:scale-90 transition-all duration-150 disabled:opacity-40"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={fitAllInDimension}
            aria-label="Fit all players"
            title="Fit all players & waypoints"
            className="h-9 w-9 flex items-center justify-center rounded-xl bg-[#0b0e0d]/85 border border-white/20 text-teal-300 hover:bg-[#141816] active:scale-90 transition-all duration-150"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setCenter({ x: 0, z: 0 });
              setHalfSpan(DEFAULT_SPAN);
            }}
            aria-label="Center on spawn"
            title="Center on Spawn (0, 0)"
            className="h-9 w-9 flex items-center justify-center rounded-xl bg-[#0b0e0d]/85 border border-white/20 text-white/85 hover:bg-[#141816]"
          >
            <Home className="h-4 w-4" />
          </button>
        </div>

        {/* Bottom-Left Selected Player / Waypoint Card */}
        {(selectedPlayer || selectedWaypoint) && (
          <div className="absolute bottom-3 left-3 max-w-[calc(100%-70px)] rounded-xl bg-[#0b0e0d]/92 backdrop-blur-xs border border-white/20 px-3 py-2 text-xs text-white flex items-center gap-2.5 shadow-lg">
            {selectedPlayer ? (
              <>
                {(() => {
                  const headUrl = getPlayerHeadUrl(
                    selectedPlayer.name,
                    Boolean(selectedPlayer.bedrock),
                  );
                  return headUrl ? (
                    <img
                      src={headUrl}
                      alt=""
                      className="h-7 w-7 rounded-md shrink-0 bg-[#1b2320]"
                    />
                  ) : (
                    <div className="h-7 w-7 rounded-md shrink-0 bg-teal-500/25 border border-teal-400/40 flex items-center justify-center text-xs font-bold text-teal-200">
                      {selectedPlayer.name.replace(/^\./, '').charAt(0).toUpperCase() || '?'}
                    </div>
                  );
                })()}
                <div className="min-w-0">
                  <div className="font-bold flex items-center gap-1.5 truncate">
                    <span>{selectedPlayer.name}</span>
                    <span
                      className={`text-[10px] px-1.5 rounded ${
                        selectedPlayer.online
                          ? 'bg-emerald-500/25 text-emerald-300'
                          : 'bg-slate-500/30 text-slate-300'
                      }`}
                    >
                      {selectedPlayer.online ? 'Online' : 'Offline'}
                    </span>
                  </div>
                  <div className="font-mono text-[10.5px] text-white/75 truncate">
                    {formatDimension(selectedPlayer.dimension)} · {Math.round(selectedPlayer.x)},{' '}
                    {Math.round(selectedPlayer.y)}, {Math.round(selectedPlayer.z)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => focusPlayer(selectedPlayer, 40)}
                  className="shrink-0 rounded-lg bg-teal-600 hover:bg-teal-500 px-2 py-1 text-[10.5px] font-bold text-white"
                >
                  Zoom 1:1
                </button>
                {!isViewer && serverOnline && selectedPlayer.online && (
                  <button
                    type="button"
                    onClick={() => onAction('cmd', `tp ${selectedPlayer.name} 0 100 0`)}
                    className="shrink-0 rounded-lg border border-sky-400/40 bg-sky-500/20 px-2 py-1 text-[10.5px] font-bold text-sky-200"
                  >
                    TP 0,0
                  </button>
                )}
              </>
            ) : (
              selectedWaypoint && (
                <>
                  <MapPin className="h-4 w-4 text-amber-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold truncate">{selectedWaypoint.name}</div>
                    <div className="font-mono text-[10.5px] text-white/75">
                      {Math.round(selectedWaypoint.x)}, {Math.round(selectedWaypoint.y)},{' '}
                      {Math.round(selectedWaypoint.z)}
                    </div>
                  </div>
                  {!isViewer && (
                    <button
                      type="button"
                      onClick={() => {
                        onSaveWaypoint({ action: 'delete', name: selectedWaypoint.name });
                        setSelectedWpName(null);
                      }}
                      className="shrink-0 rounded-lg border border-rose-400/40 bg-rose-500/20 p-1.5 text-rose-300"
                      aria-label="Delete waypoint"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </>
              )
            )}
            <button
              type="button"
              onClick={() => {
                setSelectedName(null);
                setSelectedWpName(null);
              }}
              aria-label="Dismiss selection"
              className="shrink-0 text-white/60 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Clean Bottom Strip: Quick Player Jump + Waypoints */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-7 rounded-2xl border border-[#e2e5df] dark:border-[#232c28] bg-white dark:bg-[#151b19] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
              <Users className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              <span>Players ({allPlayers.length})</span>
            </span>
            <span className="text-[11px] text-[#7a847e]">Tap to focus &amp; inspect 1:1 terrain</span>
          </div>

          {allPlayers.length === 0 ? (
            <div className="text-xs text-[#7a847e] py-2">No saved player coordinates yet.</div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {allPlayers.map((p) => {
                const isSel = selectedName?.toLowerCase() === p.name.toLowerCase();
                return (
                  <button
                    key={p.uuid}
                    type="button"
                    onClick={() => focusPlayer(p, 96)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-colors ${
                      isSel
                        ? 'border-teal-600/50 dark:border-teal-400/50 bg-teal-50 dark:bg-teal-500/15'
                        : 'border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#0f1412] hover:bg-[#e8ebe5] dark:hover:bg-[#1b2320]'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        p.online ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                    />
                    <span className="text-xs font-bold text-[#141816] dark:text-[#eef2f0]">
                      {p.name}
                    </span>
                    <span className="text-[10.5px] font-mono text-[#525c57] dark:text-[#94a39c]">
                      {Math.round(p.x)}, {Math.round(p.z)} ·{' '}
                      {formatDimension(p.dimension).replace('The ', '')}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#e2e5df] dark:border-[#232c28] bg-white dark:bg-[#151b19] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
              <Navigation className="h-3.5 w-3.5 text-amber-500" />
              <span>Waypoints ({dimWaypoints.length})</span>
            </span>
            {!isViewer && (
              <button
                type="button"
                onClick={() => {
                  if (!showAddWaypoint) {
                    setWpX(String(center.x));
                    setWpZ(String(center.z));
                  }
                  setShowAddWaypoint((v) => !v);
                }}
                className="rounded-lg border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#0f1412] px-2.5 py-1 text-[11px] font-bold text-[#141816] dark:text-[#eef2f0]"
              >
                {showAddWaypoint ? 'Cancel' : '+ Add Waypoint'}
              </button>
            )}
          </div>

          {showAddWaypoint && !isViewer && (
            <form onSubmit={handleAddWaypoint} className="grid grid-cols-4 gap-1.5 pt-1">
              <input
                type="text"
                placeholder="Label"
                value={wpName}
                onChange={(e) => setWpName(e.target.value)}
                required
                className="col-span-4 h-9 rounded-lg border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#0f1412] px-2.5 text-xs text-[#141816] dark:text-[#eef2f0] outline-none"
              />
              <input
                type="number"
                value={wpX}
                onChange={(e) => setWpX(e.target.value)}
                placeholder="X"
                className="h-9 rounded-lg border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#0f1412] px-2 text-xs font-mono text-[#141816] dark:text-[#eef2f0] outline-none"
              />
              <input
                type="number"
                value={wpY}
                onChange={(e) => setWpY(e.target.value)}
                placeholder="Y"
                className="h-9 rounded-lg border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#0f1412] px-2 text-xs font-mono text-[#141816] dark:text-[#eef2f0] outline-none"
              />
              <input
                type="number"
                value={wpZ}
                onChange={(e) => setWpZ(e.target.value)}
                placeholder="Z"
                className="h-9 rounded-lg border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#0f1412] px-2 text-xs font-mono text-[#141816] dark:text-[#eef2f0] outline-none"
              />
              <button
                type="submit"
                disabled={savingWp || !wpName.trim()}
                className="h-9 rounded-lg bg-teal-700 dark:bg-teal-500 text-xs font-bold text-white dark:text-[#0b0e0d] disabled:opacity-50"
              >
                Save
              </button>
            </form>
          )}

          {dimWaypoints.length === 0 ? (
            <div className="text-xs text-[#7a847e] py-1">
              No waypoints in {formatDimension(dimension)}.
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {dimWaypoints.map((w) => (
                <div
                  key={`${w.dimension}-${w.name}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#0f1412] pl-2.5 pr-1.5 py-1 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setCenter({ x: Math.round(w.x), z: Math.round(w.z) });
                      setHalfSpan((prev) => Math.min(prev, 140));
                      setSelectedWpName(w.name);
                      setSelectedName(null);
                    }}
                    className="font-bold text-[#141816] dark:text-[#eef2f0] hover:text-teal-600"
                  >
                    {w.name}{' '}
                    <span className="font-mono text-[10px] font-normal text-[#525c57] dark:text-[#94a39c]">
                      ({Math.round(w.x)}, {Math.round(w.z)})
                    </span>
                  </button>
                  {!isViewer && (
                    <button
                      type="button"
                      onClick={() => onSaveWaypoint({ action: 'delete', name: w.name })}
                      aria-label={`Delete waypoint ${w.name}`}
                      className="p-0.5 text-[#7a847e] hover:text-rose-500"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

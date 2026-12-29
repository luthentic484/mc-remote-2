import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Box,
  Check,
  Compass,
  Copy,
  Crosshair,
  Database,
  Eye,
  EyeOff,
  Flame,
  Grid3X3,
  HardDrive,
  Layers,
  Loader2,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Minimize2,
  Navigation,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Radio,
  RefreshCw,
  Route,
  Skull,
  Trash2,
  UserCheck,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  ActionName,
  ConnectionMode,
  LedgerResponse,
  MapBlockInfo,
  MapSource,
  RadarPlayer,
  RadarResponse,
  TrailPoint,
  Waypoint,
} from '../types/server';
import { buildMapTileUrl } from '../utils/apiClient';
import { renderDemoRegionTileCanvas } from '../utils/demoWorldMap';
import type { MapFocusTarget } from '../utils/ledgerTools';
import { formatIstDateTime, formatIstFromEpoch } from '../utils/istTime';
import {
  blockToChunk,
  blockToRegion,
  calculateTrailDistanceBlocks,
  formatBiomeId,
  formatDimension,
  getPlayerHeadUrl,
  normalizeMapDimension,
  pickPlayerTrailColor,
  type MapDimension,
} from '../utils/playerFormat';
import { RENDER_RADIUS_PRESETS, type RenderRadiusPreset } from '../utils/voxelGeometry';

interface WorldMapTabProps {
  radar: RadarResponse | null;
  ledger: LedgerResponse | null;
  loading: boolean;
  serverOnline: boolean;
  isViewer: boolean;
  mode: ConnectionMode;
  apiUrl: string;
  token: string;
  source: MapSource;
  backup?: string;
  onChangeSource: (src: MapSource) => void;
  onRefresh: (opts: { syncLive: boolean; flush?: boolean; silent?: boolean; source?: MapSource }) => void;
  onInspectBlock: (opts: { dim: MapDimension; x: number; y?: number; z: number; source: MapSource }) => Promise<MapBlockInfo>;
  onSaveWaypoint: (payload: {
    action: 'add' | 'delete';
    name: string;
    dimension?: string;
    x?: number;
    y?: number;
    z?: number;
    color?: string;
  }) => Promise<void> | void;
  onClearTrails: (player?: string) => Promise<void> | void;
  onInspectPlayer: (player: { uuid?: string; name?: string; sync?: boolean }) => void;
  onAction: (action: ActionName, cmd?: string) => Promise<void> | void;
  focusTarget?: MapFocusTarget | null;
  onConsumeFocusTarget?: () => void;
}

const DIMENSIONS: readonly MapDimension[] = ['overworld', 'the_nether', 'the_end'];
const ZOOM_PRESETS: readonly { label: string; zoom: number }[] = [
  { label: '0.25x', zoom: 0.25 },
  { label: '1x', zoom: 1 },
  { label: '4x', zoom: 4 },
  { label: '10x', zoom: 10 },
];

type TileEntry =
  | { status: 'loading' }
  | { status: 'error'; msg?: string }
  | { status: 'ready'; drawable: CanvasImageSource };

const LazyWorldMap3DCanvas = React.lazy(() =>
  import('./WorldMap3DCanvas').then((m) => ({ default: m.WorldMap3DCanvas })),
);

type SidePanelTab = 'players' | 'waypoints' | 'layers';

const DIM_BG: Record<MapDimension, string> = {
  overworld: '#0a110f',
  the_nether: '#160b0b',
  the_end: '#0d0a16',
};

export const WorldMapTab: React.FC<WorldMapTabProps> = ({
  radar,
  ledger,
  loading,
  serverOnline,
  isViewer,
  mode,
  apiUrl,
  token,
  source,
  backup,
  onChangeSource,
  onRefresh,
  onInspectBlock,
  onSaveWaypoint,
  onClearTrails,
  onInspectPlayer,
  onAction,
  focusTarget = null,
  onConsumeFocusTarget,
}) => {
  const [dimension, setDimension] = useState<MapDimension>('overworld');
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [sideTab, setSideTab] = useState<SidePanelTab>('players');
  const [fullscreen, setFullscreen] = useState(false);
  const [fsDrawerOpen, setFsDrawerOpen] = useState(false);
  const [autoSyncLive, setAutoSyncLive] = useState(true);
  const [flushingBlocks, setFlushingBlocks] = useState(false);
  const [flushSeq, setFlushSeq] = useState(0);
  const [tileDiagError, setTileDiagError] = useState<string | null>(null);
  const [cameraGoal, setCameraGoal] = useState<{
    x: number;
    y?: number;
    z: number;
    distance?: number;
    seq: number;
  } | null>(null);

  // Layer toggles (overlays default OFF for a clean world view)
  const [showTrails, setShowTrails] = useState(false);
  const [showWaypoints, setShowWaypoints] = useState(false);
  const [showBedsDeaths, setShowBedsDeaths] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [showOfflinePlayers, setShowOfflinePlayers] = useState(false);
  const [showLedgerPins, setShowLedgerPins] = useState(false);
  const [showPlayerLabels, setShowPlayerLabels] = useState(true);
  const [flyMode, setFlyMode] = useState(false);
  const [renderRadius, setRenderRadius] = useState<RenderRadiusPreset['id']>('near');
  const [hiddenTrailPlayers, setHiddenTrailPlayers] = useState<Record<string, boolean>>({});
  const [highlightedPlayer, setHighlightedPlayer] = useState<string | null>(null);
  const [followPlayerName, setFollowPlayerName] = useState<string | null>(null);
  const [activeFocusLabel, setActiveFocusLabel] = useState<string | null>(null);

  // Selected / inspected block state
  const [selectedCoord, setSelectedCoord] = useState<{ x: number; y?: number; z: number } | null>(null);
  const [inspectedBlock, setInspectedBlock] = useState<MapBlockInfo | null>(null);
  const [inspectingBlock, setInspectingBlock] = useState(false);
  const [hoverWorld, setHoverWorld] = useState<{ x: number; y?: number; z: number } | null>(null);
  const [copiedTp, setCopiedTp] = useState(false);

  // Waypoint form
  const [wpName, setWpName] = useState('');
  const [wpX, setWpX] = useState('0');
  const [wpY, setWpY] = useState('64');
  const [wpZ, setWpZ] = useState('0');
  const [wpColor, setWpColor] = useState('#f59e0b');
  const [savingWp, setSavingWp] = useState(false);

  // Camera state stored in ref for smooth 60fps interaction + mirrored zoom state for HUD
  const camRef = useRef<{ x: number; z: number; zoom: number }>({ x: 0, z: 0, zoom: 1.0 });
  const [zoomHud, setZoomHud] = useState<number>(1.0);
  const autoCenteredRef = useRef(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fullscreenShellRef = useRef<HTMLElement | null>(null);
  const tileCacheRef = useRef<Map<string, TileEntry>>(new Map());
  const headCacheRef = useRef<Map<string, HTMLImageElement | 'loading' | 'error'>>(new Map());
  const rafRef = useRef<number | null>(null);
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;

  const scheduleDraw = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      drawCanvasRef.current?.();
    });
  }, []);

  // Pointer tracking for pan + pinch zoom
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragMetaRef = useRef<{
    startX: number;
    startY: number;
    moved: boolean;
    prevPinchDist: number | null;
  }>({ startX: 0, startY: 0, moved: false, prevPinchDist: null });

  const allPlayers = useMemo(
    () =>
      (radar?.players ?? [])
        .filter((p) => p.name.toLowerCase() !== 'playitprobe')
        .map((p) => ({
          ...p,
          normDim: normalizeMapDimension(p.dimension),
          color: pickPlayerTrailColor(p.name),
        })),
    [radar?.players],
  );

  const dimPlayers = useMemo(
    () =>
      allPlayers.filter(
        (p) => p.normDim === dimension && (showOfflinePlayers || p.online),
      ),
    [allPlayers, dimension, showOfflinePlayers],
  );

  const allWaypoints = useMemo(
    () =>
      (radar?.waypoints ?? []).map((w) => ({
        ...w,
        normDim: normalizeMapDimension(w.dimension),
      })),
    [radar?.waypoints],
  );

  const dimWaypoints = useMemo(
    () => allWaypoints.filter((w) => w.normDim === dimension),
    [allWaypoints, dimension],
  );

  const dimLedgerEvents = useMemo(() => {
    if (!showLedgerPins || isViewer || !ledger?.events) return [];
    return ledger.events
      .filter((ev) => normalizeMapDimension(ev.world) === dimension)
      .slice(0, 60);
  }, [showLedgerPins, isViewer, ledger?.events, dimension]);

  const exploredRegions = useMemo(() => {
    const raw = radar?.regions?.[dimension] ?? [];
    const revs = radar?.region_revs?.[dimension] ?? {};
    return raw.map(([rx, rz]) => ({
      rx,
      rz,
      rev: revs[`${rx},${rz}`] ?? 0,
    }));
  }, [radar?.regions, radar?.region_revs, dimension]);

  const regionSet = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of exploredRegions) {
      map.set(`${r.rx},${r.rz}`, r.rev);
    }
    return map;
  }, [exploredRegions]);

  // Periodic live coordinate & trail polling while Map tab is open (Demo already ticks in App.tsx)
  useEffect(() => {
    if (mode !== 'real' || !autoSyncLive || source !== 'live') return;
    const id = window.setInterval(() => {
      onRefreshRef.current({ syncLive: serverOnline && !isViewer, silent: true, source });
    }, 10000);
    return () => window.clearInterval(id);
  }, [mode, autoSyncLive, source, serverOnline, isViewer]);

  // Initial auto-center onto first online player (or first player, or 0,0)
  useEffect(() => {
    if (autoCenteredRef.current || allPlayers.length === 0) return;
    const first = allPlayers.find((p) => p.online) ?? allPlayers[0];
    if (first) {
      autoCenteredRef.current = true;
      setDimension(first.normDim);
      camRef.current = { x: first.x, z: first.z, zoom: 1.5 };
      setZoomHud(1.5);
    }
  }, [allPlayers]);

  // Keep camera following pinned player smoothly when Follow mode is ON
  useEffect(() => {
    if (!followPlayerName) return;
    const target = allPlayers.find((p) => p.name === followPlayerName);
    if (!target) return;
    if (target.normDim !== dimension) {
      setDimension(target.normDim);
    }
    camRef.current = { ...camRef.current, x: target.x, z: target.z };
    scheduleDraw();
  }, [allPlayers, followPlayerName, dimension]);

  // Jump straight to coordinates sent from Ledger Grief Audit
  useEffect(() => {
    if (!focusTarget) return;
    setFollowPlayerName(null);
    setDimension(focusTarget.dimension);
    setSelectedCoord({ x: focusTarget.x, y: focusTarget.y, z: focusTarget.z });
    setActiveFocusLabel(focusTarget.label);
    camRef.current = { x: focusTarget.x, z: focusTarget.z, zoom: 3.5 };
    setZoomHud(3.5);
    setCameraGoal((prev) => ({
      x: focusTarget.x,
      y: focusTarget.y,
      z: focusTarget.z,
      distance: 36,
      seq: (prev?.seq ?? 0) + 1,
    }));
    scheduleDraw();
    onConsumeFocusTarget?.();
  }, [focusTarget, onConsumeFocusTarget, scheduleDraw]);

  // Escape exits fullscreen map (unless fly mode captures Esc first to exit flying)
  useEffect(() => {
    if (!fullscreen) return;
    setFsDrawerOpen(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !flyMode) {
        if (document.fullscreenElement) {
          void document.exitFullscreen?.().catch(() => {});
        }
        setFullscreen(false);
      }
    };
    const onFsChange = () => {
      if (!document.fullscreenElement && fullscreenShellRef.current) {
        // Keep CSS full-viewport mode controlled by state when browser declines native fullscreen
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, [fullscreen, flyMode]);

  const toggleFullscreenMode = () => {
    setFullscreen((prev) => {
      const next = !prev;
      if (next) {
        setFsDrawerOpen(false);
        window.setTimeout(() => {
          try {
            const el = fullscreenShellRef.current;
            if (el && el.requestFullscreen && !document.fullscreenElement) {
              void el.requestFullscreen().catch(() => {});
            }
          } catch {
            // Safe fallback to fixed full-viewport mode inside iframes
          }
        }, 20);
      } else {
        try {
          if (document.fullscreenElement) {
            void document.exitFullscreen?.().catch(() => {});
          }
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  const getRegionTile = useCallback(
    (rx: number, rz: number, rev: number): TileEntry | null => {
      const key =
        mode === 'demo'
          ? `demo:${source}:${backup || ''}:${dimension}:${rx},${rz}`
          : `${source}:${backup || ''}:${dimension}:${rx},${rz}:${rev}`;
      const existing = tileCacheRef.current.get(key);
      if (existing) return existing;

      if (tileCacheRef.current.size > 140) {
        const firstKey = tileCacheRef.current.keys().next().value;
        if (firstKey) tileCacheRef.current.delete(firstKey);
      }

      if (mode === 'demo') {
        const offCanvas = renderDemoRegionTileCanvas(dimension, rx, rz, source);
        const entry: TileEntry = { status: 'ready', drawable: offCanvas };
        tileCacheRef.current.set(key, entry);
        return entry;
      }

      if (!apiUrl || apiUrl === 'offline://cached') return null;

      tileCacheRef.current.set(key, { status: 'loading' });
      const tileUrl = buildMapTileUrl(apiUrl, token, {
        dim: dimension,
        rx,
        rz,
        source,
        rev,
        backup,
      });
      fetch(tileUrl, { mode: 'cors', cache: 'default' })
        .then(async (res) => {
          if (!res.ok) {
            let errMsg = `HTTP ${res.status}`;
            try {
              const j = (await res.json()) as { msg?: string };
              if (j?.msg) errMsg = j.msg;
            } catch {
              // ignore non-JSON body
            }
            throw new Error(errMsg);
          }
          const blob = await res.blob();
          const bitmap = await createImageBitmap(blob);
          tileCacheRef.current.set(key, { status: 'ready', drawable: bitmap });
          setTileDiagError(null);
          scheduleDraw();
        })
        .catch((err) => {
          const msg = err instanceof Error ? err.message : 'Tile load error';
          tileCacheRef.current.set(key, { status: 'error', msg });
          setTileDiagError((prev) => prev ?? msg);
          scheduleDraw();
        });
      return tileCacheRef.current.get(key) ?? null;
    },
    [mode, source, backup, dimension, apiUrl, token, scheduleDraw],
  );

  const getPlayerHeadImg = useCallback(
    (player: RadarPlayer): HTMLImageElement | null => {
      const url = getPlayerHeadUrl(player.name, player.bedrock);
      if (!url) return null;
      const cur = headCacheRef.current.get(url);
      if (cur === 'loading' || cur === 'error') return null;
      if (cur) return cur;
      headCacheRef.current.set(url, 'loading');
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        headCacheRef.current.set(url, img);
        scheduleDraw();
      };
      img.onerror = () => {
        headCacheRef.current.set(url, 'error');
      };
      img.src = url;
      return null;
    },
    [scheduleDraw],
  );

  const drawCanvasRef = useRef<(() => void) | null>(null);
  drawCanvasRef.current = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const cssW = canvas.clientWidth;
    const cssH = canvas.clientHeight;
    if (cssW <= 0 || cssH <= 0) return;
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Background fill
    ctx.fillStyle = DIM_BG[dimension];
    ctx.fillRect(0, 0, cssW, cssH);

    const { x: camX, z: camZ, zoom } = camRef.current;
    const halfW = cssW / 2;
    const halfH = cssH / 2;
    const toScreenX = (wx: number) => (wx - camX) * zoom + halfW;
    const toScreenY = (wz: number) => (wz - camZ) * zoom + halfH;

    const minWx = camX - halfW / zoom;
    const maxWx = camX + halfW / zoom;
    const minWz = camZ - halfH / zoom;
    const maxWz = camZ + halfH / zoom;

    const minRx = Math.floor(minWx / 512);
    const maxRx = Math.floor(maxWx / 512);
    const minRz = Math.floor(minWz / 512);
    const maxRz = Math.floor(maxWz / 512);

    // 1. Render 1:1 Block-by-Block Region Tiles
    ctx.imageSmoothingEnabled = zoom < 1.25;
    for (let rz = minRz; rz <= maxRz; rz += 1) {
      for (let rx = minRx; rx <= maxRx; rx += 1) {
        const rev = regionSet.get(`${rx},${rz}`);
        const sx = toScreenX(rx * 512);
        const sy = toScreenY(rz * 512);
        const sizePx = 512 * zoom;

        if (rev === undefined && regionSet.size > 0) {
          continue;
        }
        if (regionSet.size === 0 && mode !== 'demo') {
          continue;
        }

        const tile = getRegionTile(rx, rz, rev ?? 0);
        if (tile && tile.status === 'ready') {
          ctx.drawImage(tile.drawable, sx, sy, sizePx, sizePx);
        } else {
          ctx.fillStyle = 'rgba(20, 36, 32, 0.45)';
          ctx.fillRect(sx, sy, sizePx, sizePx);
          ctx.strokeStyle = 'rgba(45, 212, 191, 0.25)';
          ctx.lineWidth = 1;
          ctx.strokeRect(sx + 0.5, sy + 0.5, sizePx - 1, sizePx - 1);
          if (sizePx >= 64) {
            ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
            ctx.font = '600 11px "JetBrains Mono", monospace';
            ctx.fillText(
              tile?.status === 'loading' ? `Loading r.${rx}.${rz}...` : `r.${rx}.${rz}`,
              sx + 8,
              sy + 18,
            );
          }
        }
      }
    }

    // 2. Chunk, Region & Block Grid Overlay
    if (showGrid) {
      // Individual 1x1 block grid when deeply zoomed in (>= 8 px per block)
      if (zoom >= 8) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        const bxStart = Math.floor(minWx);
        const bxEnd = Math.ceil(maxWx);
        const bzStart = Math.floor(minWz);
        const bzEnd = Math.ceil(maxWz);
        for (let bx = bxStart; bx <= bxEnd; bx += 1) {
          const sx = toScreenX(bx);
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx, cssH);
        }
        for (let bz = bzStart; bz <= bzEnd; bz += 1) {
          const sy = toScreenY(bz);
          ctx.moveTo(0, sy);
          ctx.lineTo(cssW, sy);
        }
        ctx.stroke();
      }

      // 16x16 Chunk Grid when zoom >= 1.15
      if (zoom >= 1.15) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        const cStart = Math.floor(minWx / 16) * 16;
        const cEnd = Math.ceil(maxWx / 16) * 16;
        for (let wx = cStart; wx <= cEnd; wx += 16) {
          const sx = toScreenX(wx);
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx, cssH);
        }
        const czStart = Math.floor(minWz / 16) * 16;
        const czEnd = Math.ceil(maxWz / 16) * 16;
        for (let wz = czStart; wz <= czEnd; wz += 16) {
          const sy = toScreenY(wz);
          ctx.moveTo(0, sy);
          ctx.lineTo(cssW, sy);
        }
        ctx.stroke();
      }

      // 512x512 Region Grid
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.28)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let rx = minRx; rx <= maxRx + 1; rx += 1) {
        const sx = toScreenX(rx * 512);
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, cssH);
      }
      for (let rz = minRz; rz <= maxRz + 1; rz += 1) {
        const sy = toScreenY(rz * 512);
        ctx.moveTo(0, sy);
        ctx.lineTo(cssW, sy);
      }
      ctx.stroke();

      // Origin (0, 0) Axis
      const ox = toScreenX(0);
      const oz = toScreenY(0);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      if (ox >= 0 && ox <= cssW) {
        ctx.moveTo(ox, 0);
        ctx.lineTo(ox, cssH);
      }
      if (oz >= 0 && oz <= cssH) {
        ctx.moveTo(0, oz);
        ctx.lineTo(cssW, oz);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 3. Ledger Grief Overlay (Optional)
    for (const ev of dimLedgerEvents) {
      const sx = toScreenX(ev.x + 0.5);
      const sy = toScreenY(ev.z + 0.5);
      if (sx < -20 || sx > cssW + 20 || sy < -20 || sy > cssH + 20) continue;
      const isBreakOrKill = ev.action.includes('break') || ev.action.includes('kill') || ev.action.includes('remove');
      ctx.fillStyle = ev.rolled_back
        ? 'rgba(148, 163, 184, 0.5)'
        : isBreakOrKill
          ? 'rgba(244, 63, 94, 0.85)'
          : 'rgba(56, 189, 248, 0.85)';
      ctx.beginPath();
      ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#090d0c';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // 4. Player Trails Layer
    if (showTrails && radar?.trails) {
      for (const [playerKey, pts] of Object.entries(radar.trails)) {
        if (hiddenTrailPlayers[playerKey]) continue;
        if (!Array.isArray(pts) || pts.length === 0) continue;
        const dimPts = pts.filter((pt) => normalizeMapDimension(pt.dim) === dimension);
        if (dimPts.length < 2) continue;

        const color = pickPlayerTrailColor(playerKey);
        const isHighlighted = !highlightedPlayer || highlightedPlayer === playerKey;
        ctx.save();
        ctx.globalAlpha = isHighlighted ? 0.92 : 0.22;

        // Soft outer glow
        ctx.strokeStyle = color;
        ctx.lineWidth = isHighlighted ? 5.5 : 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = isHighlighted ? 0.24 : 0.08;
        ctx.beginPath();
        dimPts.forEach((pt, i) => {
          const sx = toScreenX(pt.x);
          const sy = toScreenY(pt.z);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.stroke();

        // Crisp inner trail line
        ctx.globalAlpha = isHighlighted ? 0.94 : 0.26;
        ctx.lineWidth = isHighlighted ? 2.4 : 1.5;
        ctx.beginPath();
        dimPts.forEach((pt, i) => {
          const sx = toScreenX(pt.x);
          const sy = toScreenY(pt.z);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.stroke();

        // Trail breadcrumb nodes
        ctx.fillStyle = color;
        for (let i = 0; i < dimPts.length; i += 1) {
          if (i !== 0 && i !== dimPts.length - 1 && i % 3 !== 0) continue;
          const sx = toScreenX(dimPts[i].x);
          const sy = toScreenY(dimPts[i].z);
          if (sx < -10 || sx > cssW + 10 || sy < -10 || sy > cssH + 10) continue;
          ctx.beginPath();
          ctx.arc(sx, sy, i === 0 ? 3.5 : 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 5. Beds & Death Markers
    if (showBedsDeaths) {
      for (const pl of allPlayers) {
        if (pl.spawn_pos && normalizeMapDimension(pl.spawn_pos.dimension) === dimension) {
          const sx = toScreenX(pl.spawn_pos.x);
          const sy = toScreenY(pl.spawn_pos.z);
          if (sx >= -30 && sx <= cssW + 30 && sy >= -30 && sy <= cssH + 30) {
            ctx.fillStyle = '#059669';
            ctx.strokeStyle = '#ecfdf5';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(sx - 7, sy - 7, 14, 14, 4);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = '700 9px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('B', sx, sy + 3);
            ctx.textAlign = 'left';
          }
        }
        if (pl.death_pos && normalizeMapDimension(pl.death_pos.dimension) === dimension) {
          const sx = toScreenX(pl.death_pos.x);
          const sy = toScreenY(pl.death_pos.z);
          if (sx >= -30 && sx <= cssW + 30 && sy >= -30 && sy <= cssH + 30) {
            ctx.strokeStyle = '#fb7185';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(sx - 5, sy - 5);
            ctx.lineTo(sx + 5, sy + 5);
            ctx.moveTo(sx + 5, sy - 5);
            ctx.lineTo(sx - 5, sy + 5);
            ctx.stroke();
            ctx.font = '600 10px "JetBrains Mono", monospace';
            const dl = `${pl.name} Death`;
            const dlw = ctx.measureText(dl).width;
            ctx.fillStyle = 'rgba(24, 12, 16, 0.88)';
            ctx.beginPath();
            ctx.roundRect(sx + 7, sy - 7, dlw + 8, 14, 4);
            ctx.fill();
            ctx.fillStyle = '#fecdd3';
            ctx.fillText(dl, sx + 11, sy + 3);
          }
        }
      }
    }

    // 6. Waypoints
    if (showWaypoints) {
      for (const wp of dimWaypoints) {
        const sx = toScreenX(wp.x);
        const sy = toScreenY(wp.z);
        if (sx < -60 || sx > cssW + 60 || sy < -60 || sy > cssH + 60) continue;
        const wpCol = wp.color || '#f59e0b';
        ctx.fillStyle = wpCol;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 8);
        ctx.lineTo(sx + 7, sy);
        ctx.lineTo(sx, sy + 8);
        ctx.lineTo(sx - 7, sy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
        const tw = ctx.measureText(wp.name).width;
        ctx.fillStyle = 'rgba(11, 16, 14, 0.82)';
        ctx.beginPath();
        ctx.roundRect(sx + 10, sy - 10, tw + 10, 18, 5);
        ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.fillText(wp.name, sx + 15, sy + 3);
      }
    }

    // 7. Player Pins (Live Heads + Coords)
    for (const pl of dimPlayers) {
      const sx = toScreenX(pl.x);
      const sy = toScreenY(pl.z);
      if (sx < -80 || sx > cssW + 80 || sy < -80 || sy > cssH + 80) continue;
      const isFocused = followPlayerName === pl.name || highlightedPlayer === pl.name;
      const r = pl.online ? 12 : 9.5;

      // Online outer ring
      if (pl.online) {
        ctx.strokeStyle = pl.color;
        ctx.lineWidth = isFocused ? 3 : 2;
        ctx.beginPath();
        ctx.arc(sx, sy, r + 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      const headImg = getPlayerHeadImg(pl);
      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.clip();
      if (headImg) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(headImg, sx - r, sy - r, r * 2, r * 2);
      } else {
        ctx.fillStyle = pl.color;
        ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
        ctx.fillStyle = '#090d0c';
        ctx.font = '800 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(pl.name.replace(/^\./, '').slice(0, 2).toUpperCase(), sx, sy + 3.5);
        ctx.textAlign = 'left';
      }
      ctx.restore();

      ctx.strokeStyle = pl.online ? '#ffffff' : '#94a3b8';
      ctx.lineWidth = isFocused ? 2.5 : 1.75;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.stroke();

      if (showPlayerLabels) {
        const nameText = pl.name;
        const coordText = `${Math.round(pl.x)}, ${Math.round(pl.z)}`;
        ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
        const nw = ctx.measureText(nameText).width;
        ctx.font = '500 9px "JetBrains Mono", monospace';
        const cw = ctx.measureText(coordText).width;
        const padX = 8;
        const dotW = 9;
        const pillW = Math.max(nw + dotW, cw) + padX * 2;
        const pillH = 26;
        const px0 = sx - pillW / 2;
        const py0 = sy + r + 5;
        ctx.fillStyle = pl.online ? 'rgba(9, 15, 13, 0.86)' : 'rgba(20, 26, 24, 0.78)';
        ctx.beginPath();
        ctx.roundRect(px0, py0, pillW, pillH, 8);
        ctx.fill();
        ctx.strokeStyle = pl.online ? 'rgba(255, 255, 255, 0.16)' : 'rgba(148, 163, 184, 0.3)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Live status dot + name
        ctx.fillStyle = pl.online ? '#34d399' : '#94a3b8';
        ctx.beginPath();
        ctx.arc(px0 + padX + 2.5, py0 + 9.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = pl.online ? '#f3f6f4' : '#cbd5e1';
        ctx.fillText(nameText, px0 + padX + dotW, py0 + 13);

        ctx.font = '500 9px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(156, 176, 167, 0.9)';
        ctx.fillText(coordText, px0 + padX, py0 + 22.5);
      }
    }

    // 8. Selected Block Target Reticle (exact 1x1 block highlight)
    if (selectedCoord) {
      const bx = Math.floor(selectedCoord.x);
      const bz = Math.floor(selectedCoord.z);
      const sx = toScreenX(bx);
      const sy = toScreenY(bz);
      const bSize = Math.max(8, zoom);
      const drawX = zoom >= 1 ? sx : sx - bSize / 2;
      const drawY = zoom >= 1 ? sy : sy - bSize / 2;
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 2;
      ctx.strokeRect(drawX, drawY, bSize, bSize);
      ctx.fillStyle = 'rgba(45, 212, 191, 0.22)';
      ctx.fillRect(drawX, drawY, bSize, bSize);
    }

    ctx.restore();
  };

  useEffect(() => {
    scheduleDraw();
  }, [
    scheduleDraw,
    viewMode,
    dimension,
    exploredRegions,
    dimPlayers,
    dimWaypoints,
    dimLedgerEvents,
    radar?.trails,
    showTrails,
    showWaypoints,
    showBedsDeaths,
    showGrid,
    showOfflinePlayers,
    showPlayerLabels,
    hiddenTrailPlayers,
    highlightedPlayer,
    followPlayerName,
    selectedCoord,
    fullscreen,
  ]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => scheduleDraw());
    ro.observe(el);
    return () => ro.disconnect();
  }, [scheduleDraw]);

  const zoomBy = (factor: number, focalCssX?: number, focalCssY?: number) => {
    const canvas = canvasRef.current;
    const cssW = canvas?.clientWidth ?? 600;
    const cssH = canvas?.clientHeight ?? 400;
    const fx = focalCssX ?? cssW / 2;
    const fy = focalCssY ?? cssH / 2;
    const prev = camRef.current;
    const nextZoom = Math.max(0.12, Math.min(24, prev.zoom * factor));
    const worldX = (fx - cssW / 2) / prev.zoom + prev.x;
    const worldZ = (fy - cssH / 2) / prev.zoom + prev.z;
    camRef.current = {
      x: worldX - (fx - cssW / 2) / nextZoom,
      z: worldZ - (fy - cssH / 2) / nextZoom,
      zoom: nextZoom,
    };
    setZoomHud(Number(nextZoom.toFixed(2)));
    scheduleDraw();
  };

  const setZoomAbsolute = (targetZoom: number) => {
    const clamped = Math.max(0.12, Math.min(24, targetZoom));
    camRef.current = { ...camRef.current, zoom: clamped };
    setZoomHud(clamped);
    scheduleDraw();
  };

  const centerOn = (x: number, z: number, targetZoom?: number, y?: number) => {
    const nextZoom = targetZoom ?? camRef.current.zoom;
    camRef.current = { x, z, zoom: nextZoom };
    setZoomHud(Number(nextZoom.toFixed(2)));
    setCameraGoal((prev) => ({
      x,
      y,
      z,
      distance: targetZoom && targetZoom >= 2 ? 36 : undefined,
      seq: (prev?.seq ?? 0) + 1,
    }));
    scheduleDraw();
  };

  const triggerInspectCoord = async (bx: number, bz: number, by?: number) => {
    setSelectedCoord({ x: bx, y: by, z: bz });
    setWpX(String(bx));
    if (by !== undefined) setWpY(String(by + 1));
    setWpZ(String(bz));
    setInspectingBlock(true);
    try {
      const info = await onInspectBlock({ dim: dimension, x: bx, y: by, z: bz, source });
      setInspectedBlock(info);
      if (info.y !== null && Number.isFinite(info.y)) {
        setSelectedCoord({ x: bx, y: info.y, z: bz });
        setWpY(String(info.y + 1));
      }
    } catch {
      setInspectedBlock({
        found: false,
        x: bx,
        y: null,
        z: bz,
        block_id: 'minecraft:unknown',
        block_name: 'Coordinates Selected',
        biome: '',
        water_depth: 0,
        color: '#2dd4bf',
        chunk: [blockToChunk(bx), blockToChunk(bz)],
        region: [blockToRegion(bx), blockToRegion(bz)],
      });
    } finally {
      setInspectingBlock(false);
    }
  };

  const screenToWorld = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, z: 0, sx: 0, sy: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const { x: camX, z: camZ, zoom } = camRef.current;
    return {
      x: (sx - rect.width / 2) / zoom + camX,
      z: (sy - rect.height / 2) / zoom + camZ,
      sx,
      sy,
    };
  };

  const handleCanvasTap = async (clientX: number, clientY: number) => {
    const { x: wx, z: wz, sx, sy } = screenToWorld(clientX, clientY);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const halfW = canvas.clientWidth / 2;
    const halfH = canvas.clientHeight / 2;
    const { x: camX, z: camZ, zoom } = camRef.current;

    // 1. Check player pin hit
    for (const pl of dimPlayers) {
      const px = (pl.x - camX) * zoom + halfW;
      const py = (pl.z - camZ) * zoom + halfH;
      if (Math.hypot(sx - px, sy - py) <= 18) {
        setHighlightedPlayer((prev) => (prev === pl.name ? null : pl.name));
        setFollowPlayerName(pl.name);
        centerOn(pl.x, pl.z, undefined, pl.y + 1);
        return;
      }
    }

    // 2. Check waypoint hit
    for (const wp of dimWaypoints) {
      const px = (wp.x - camX) * zoom + halfW;
      const py = (wp.z - camZ) * zoom + halfH;
      if (Math.hypot(sx - px, sy - py) <= 16) {
        centerOn(wp.x, wp.z, undefined, wp.y + 1);
        setSelectedCoord({ x: Math.floor(wp.x), y: Math.floor(wp.y), z: Math.floor(wp.z) });
        return;
      }
    }

    // 3. Inspect exact 1x1 block at tapped world coordinate
    const bx = Math.floor(wx);
    const bz = Math.floor(wz);
    await triggerInspectCoord(bx, bz);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 1) {
      dragMetaRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        prevPinchDist: null,
      };
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      dragMetaRef.current.prevPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      dragMetaRef.current.moved = true;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const worldPt = screenToWorld(e.clientX, e.clientY);
    setHoverWorld({ x: Math.floor(worldPt.x), z: Math.floor(worldPt.z) });

    if (!pointersRef.current.has(e.pointerId)) return;
    const prevPt = pointersRef.current.get(e.pointerId)!;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      const dx = e.clientX - prevPt.x;
      const dy = e.clientY - prevPt.y;
      if (Math.hypot(e.clientX - dragMetaRef.current.startX, e.clientY - dragMetaRef.current.startY) > 6) {
        dragMetaRef.current.moved = true;
        if (followPlayerName) setFollowPlayerName(null);
      }
      if (dragMetaRef.current.moved) {
        camRef.current = {
          ...camRef.current,
          x: camRef.current.x - dx / camRef.current.zoom,
          z: camRef.current.z - dy / camRef.current.zoom,
        };
        scheduleDraw();
      }
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const prevDist = dragMetaRef.current.prevPinchDist;
      if (prevDist && prevDist > 10 && dist > 10) {
        const rect = e.currentTarget.getBoundingClientRect();
        const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
        const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
        zoomBy(dist / prevDist, midX, midY);
      }
      dragMetaRef.current.prevPinchDist = dist;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasTap = pointersRef.current.size === 1 && !dragMetaRef.current.moved;
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      dragMetaRef.current.prevPinchDist = null;
    }
    if (wasTap) {
      void handleCanvasTap(e.clientX, e.clientY);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
    zoomBy(factor, e.clientX - rect.left, e.clientY - rect.top);
  };

  const handleSwitchDimension = (nextDim: MapDimension) => {
    setDimension(nextDim);
    setFlyMode(false);
    setTileDiagError(null);
    setSelectedCoord(null);
    setInspectedBlock(null);
    const dimPl =
      allPlayers.find((p) => p.normDim === nextDim && p.online) ??
      allPlayers.find((p) => p.normDim === nextDim);
    if (dimPl) {
      centerOn(dimPl.x, dimPl.z, nextDim === 'the_nether' ? 1.5 : camRef.current.zoom, dimPl.y + 1);
      return;
    }
    const dimWp = allWaypoints.find((w) => w.normDim === nextDim);
    if (dimWp) {
      centerOn(dimWp.x, dimWp.z, undefined, dimWp.y + 1);
      return;
    }
    centerOn(0, 0);
  };

  const handleAddWaypoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wpName.trim() || isViewer) return;
    setSavingWp(true);
    try {
      await onSaveWaypoint({
        action: 'add',
        name: wpName.trim(),
        dimension,
        x: Number(wpX) || 0,
        y: Number(wpY) || 64,
        z: Number(wpZ) || 0,
        color: wpColor,
      });
      setWpName('');
    } finally {
      setSavingWp(false);
    }
  };

  const handleFlushBlocks = async () => {
    setFlushingBlocks(true);
    setTileDiagError(null);
    try {
      await onRefresh({ syncLive: true, flush: true, source: 'live' });
      // Clear cached live tiles in active dimension so updated blocks reload immediately
      for (const k of Array.from(tileCacheRef.current.keys())) {
        if (k.startsWith(`live:${dimension}:`)) {
          tileCacheRef.current.delete(k);
        }
      }
      setFlushSeq((s) => s + 1);
      scheduleDraw();
    } finally {
      setFlushingBlocks(false);
    }
  };

  const handleCopyCoords = async (x: number, y: number | null, z: number) => {
    try {
      const targetY = y ?? 64;
      await navigator.clipboard.writeText(`/tp @s ${x} ${targetY} ${z}`);
      setCopiedTp(true);
      setTimeout(() => setCopiedTp(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const hasBackupSource = Boolean(radar?.latest_backup) || mode === 'demo';
  const sourceBadgeLabel =
    radar?.source_label || (source === 'backup' ? 'Latest Backup' : 'Live SSD World');

  const mapShell = (
    <section
      ref={fullscreenShellRef}
      className={
        fullscreen
          ? 'fixed inset-0 z-[120] flex flex-col bg-[#090d0c] text-[#eef2f0] mc-anim-fullscreen'
          : 'rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] overflow-hidden'
      }
    >
      {/* Top Toolbar */}
      <div
        className={`px-3 sm:px-5 py-2.5 sm:py-3 border-b flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 sm:gap-2.5 ${
          fullscreen
            ? 'border-[#232c28] bg-[#111614]'
            : 'border-[#e2e5df] dark:border-[#232c28] bg-white dark:bg-[#151b19]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700/10 dark:bg-teal-400/15 border border-teal-700/20 dark:border-teal-400/25 text-teal-700 dark:text-teal-300">
              <MapIcon className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <h2
                  className={`text-sm sm:text-base font-bold truncate ${
                    fullscreen ? 'text-white' : 'text-[#141816] dark:text-[#eef2f0]'
                  }`}
                >
                  World Surface Map
                </h2>
                <span
                  className={`hidden sm:inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-mono font-bold border ${
                    radar?.active_source === 'backup'
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {radar?.active_source === 'backup' ? (
                    <Database className="h-2.5 w-2.5" />
                  ) : (
                    <HardDrive className="h-2.5 w-2.5" />
                  )}
                  <span className="truncate max-w-[200px]">{sourceBadgeLabel}</span>
                </span>
              </div>
              <p className="text-[11px] text-[#525c57] dark:text-[#94a39c] truncate">
                {viewMode === '3d' ? '3D Minecraft' : '2D Top-down'} · {exploredRegions.length} region{exploredRegions.length === 1 ? '' : 's'}
                <span className="hidden sm:inline"> · Tap any block to inspect</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleFullscreenMode}
            aria-label={fullscreen ? 'Exit full screen map' : 'Full screen map'}
            className="sm:hidden shrink-0 h-9 w-9 inline-flex items-center justify-center rounded-xl border border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300 active:scale-95 transition-all"
          >
            {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:overflow-visible sm:flex-wrap pb-0.5 sm:pb-0">
          {/* 3D / 2D View Switcher */}
          <div className="inline-flex shrink-0 rounded-xl bg-[#eceee9] dark:bg-[#0b0e0d] p-0.5 border border-[#d6dad2] dark:border-[#232c28]">
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                viewMode === '3d'
                  ? 'bg-white dark:bg-[#1b2320] text-teal-700 dark:text-teal-300 shadow-xs'
                  : 'text-[#525c57] dark:text-[#94a39c]'
              }`}
            >
              <Box className="h-3.5 w-3.5 shrink-0" />
              <span>3D World</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('2d');
                setFlyMode(false);
              }}
              className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                viewMode === '2d'
                  ? 'bg-white dark:bg-[#1b2320] text-teal-700 dark:text-teal-300 shadow-xs'
                  : 'text-[#525c57] dark:text-[#94a39c]'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5 shrink-0" />
              <span>2D Map</span>
            </button>
          </div>

          {/* Source Toggle: Live World vs Latest Backup */}
          <div className="inline-flex shrink-0 rounded-xl bg-[#eceee9] dark:bg-[#0b0e0d] p-0.5 border border-[#d6dad2] dark:border-[#232c28]">
            <button
              type="button"
              onClick={() => onChangeSource('live')}
              className={`shrink-0 whitespace-nowrap px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                source === 'live'
                  ? 'bg-white dark:bg-[#1b2320] text-teal-700 dark:text-teal-300 shadow-xs'
                  : 'text-[#525c57] dark:text-[#94a39c]'
              }`}
            >
              Live World
            </button>
            <button
              type="button"
              disabled={!hasBackupSource}
              title={
                radar?.latest_backup
                  ? `Inspect ${radar.latest_backup.name} (${formatIstDateTime(radar.latest_backup.time, { includeSeconds: false })})`
                  : 'No Drive backup snapshot found yet'
              }
              onClick={() => onChangeSource('backup')}
              className={`shrink-0 whitespace-nowrap px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all disabled:opacity-40 ${
                source === 'backup'
                  ? 'bg-white dark:bg-[#1b2320] text-amber-700 dark:text-amber-300 shadow-xs'
                  : 'text-[#525c57] dark:text-[#94a39c]'
              }`}
            >
              Latest Backup
            </button>
          </div>

          {source === 'live' && (
            <button
              type="button"
              onClick={() => setAutoSyncLive((v) => !v)}
              aria-pressed={autoSyncLive}
              title="Automatically poll live player positions & trails every 10 seconds"
              className={`min-h-[36px] shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold active:scale-95 transition-all ${
                autoSyncLive
                  ? 'border-emerald-500/45 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c]'
              }`}
            >
              <Radio className={`h-3.5 w-3.5 shrink-0 ${autoSyncLive ? 'animate-pulse' : ''}`} />
              <span>Auto 10s</span>
            </button>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={() => onRefresh({ syncLive: serverOnline && !isViewer && source === 'live', source })}
            className="min-h-[36px] shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 px-3 py-1 text-[11px] font-bold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25 active:scale-95 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`} />
            <span>{source === 'live' && serverOnline && !isViewer ? 'Sync Coords' : 'Refresh'}</span>
          </button>

          {source === 'live' && serverOnline && !isViewer && (
            <button
              type="button"
              disabled={flushingBlocks || loading}
              onClick={handleFlushBlocks}
              title="Flush world chunks to disk (save-all) so newly built blocks appear on surface tiles"
              className="min-h-[36px] shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border border-sky-600/30 dark:border-sky-400/35 bg-sky-50 dark:bg-sky-500/15 px-3 py-1 text-[11px] font-bold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-500/25 active:scale-95 transition-all disabled:opacity-50"
            >
              {flushingBlocks ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
              ) : (
                <Layers className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>Flush Blocks</span>
            </button>
          )}

          {fullscreen && (
            <button
              type="button"
              onClick={() => setFsDrawerOpen((v) => !v)}
              aria-label={fsDrawerOpen ? 'Hide map sidebar' : 'Show map sidebar'}
              className={`min-h-[36px] inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold active:scale-95 transition-all ${
                fsDrawerOpen
                  ? 'border-teal-400/50 bg-teal-500/20 text-teal-200'
                  : 'border-[#2a3530] bg-[#1b2320] text-[#eef2f0]'
              }`}
            >
              {fsDrawerOpen ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{fsDrawerOpen ? 'Hide Panel' : 'Panel'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleFullscreenMode}
            aria-label={fullscreen ? 'Exit full screen map' : 'Full screen map'}
            className="hidden sm:inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-2.5 py-1 text-[11px] font-bold text-[#141816] dark:text-[#eef2f0] active:scale-95 transition-all"
          >
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{fullscreen ? 'Exit Full Screen' : 'Full Screen'}</span>
          </button>
        </div>
      </div>

      {/* Dimension & Zoom Strip */}
      <div
        className={`px-3.5 sm:px-5 py-2 border-b flex flex-wrap items-center justify-between gap-2 ${
          fullscreen
            ? 'border-[#232c28] bg-[#0e1312]'
            : 'border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614]'
        }`}
      >
        <div className="inline-flex rounded-xl bg-[#eceee9] dark:bg-[#0b0e0d] p-0.5 border border-[#d6dad2] dark:border-[#232c28]">
          {DIMENSIONS.map((d) => {
            const count = allPlayers.filter((p) => p.normDim === d).length;
            return (
              <button
                key={d}
                type="button"
                onClick={() => handleSwitchDimension(d)}
                className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                  dimension === d
                    ? 'bg-white dark:bg-[#1b2320] text-teal-700 dark:text-teal-300 shadow-xs'
                    : 'text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-[#eef2f0]'
                }`}
              >
                {formatDimension(d)} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          {radar?.latest_backup && (
            <span className="hidden md:inline text-[#7a847e]">
              Snapshot:{' '}
              <strong className="text-[#cbd5d0]">
                {formatIstDateTime(radar.latest_backup.time, { includeSeconds: false })}
              </strong>{' '}
              ({radar.latest_backup.size_mb.toFixed(1)} MB)
            </span>
          )}
          {viewMode === '2d' && (
            <div className="inline-flex rounded-lg bg-[#eceee9] dark:bg-[#0b0e0d] p-0.5 border border-[#d6dad2] dark:border-[#232c28]">
              {ZOOM_PRESETS.map((z) => (
                <button
                  key={z.label}
                  type="button"
                  onClick={() => setZoomAbsolute(z.zoom)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-all ${
                    Math.abs(zoomHud - z.zoom) < 0.2
                      ? 'bg-white dark:bg-[#1b2320] text-teal-700 dark:text-teal-300 shadow-xs'
                      : 'text-[#525c57] dark:text-[#94a39c]'
                  }`}
                >
                  {z.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Canvas + Map Sidebar Layout */}
      <div
        className={
          fullscreen
            ? 'flex-1 min-h-0 flex relative overflow-hidden'
            : 'p-3 sm:p-4 grid grid-cols-1 xl:grid-cols-12 gap-4 items-start'
        }
      >
        {/* Interactive 3D / 2D Canvas Viewport */}
        <div
          ref={containerRef}
          className={`relative overflow-hidden select-none ${
            fullscreen
              ? 'flex-1 h-full w-full bg-[#090d0c]'
              : 'xl:col-span-8 h-[460px] sm:h-[580px] rounded-2xl border border-[#232c28] bg-[#090d0c] shadow-xs'
          }`}
        >
          {viewMode === '3d' ? (
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center text-xs font-mono text-teal-300 gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Loading 3D World Engine...</span>
                </div>
              }
            >
              <LazyWorldMap3DCanvas
                dimension={dimension}
                source={source}
                backup={backup}
                mode={mode}
                apiUrl={apiUrl}
                token={token}
                exploredRegions={exploredRegions}
                regionSet={regionSet}
                allPlayers={allPlayers}
                dimPlayers={dimPlayers}
                dimWaypoints={dimWaypoints}
                dimLedgerEvents={dimLedgerEvents}
                trails={radar?.trails}
                showTrails={showTrails}
                showWaypoints={showWaypoints}
                showBedsDeaths={showBedsDeaths}
                showGrid={showGrid}
                showPlayerLabels={showPlayerLabels}
                flyMode={flyMode}
                hiddenTrailPlayers={hiddenTrailPlayers}
                highlightedPlayer={highlightedPlayer}
                followPlayerName={followPlayerName}
                selectedCoord={
                  selectedCoord
                    ? { x: selectedCoord.x, y: selectedCoord.y ?? inspectedBlock?.y ?? null, z: selectedCoord.z }
                    : null
                }
                cameraGoal={cameraGoal}
                flushSeq={flushSeq}
                onStopFollow={() => setFollowPlayerName(null)}
                onFlyModeChange={setFlyMode}
                onSelectPlayer={(pl) => {
                  setHighlightedPlayer((prev) => (prev === pl.name ? null : pl.name));
                  setFollowPlayerName(pl.name);
                  centerOn(pl.x, pl.z, undefined, pl.y + 1);
                }}
                onSelectWaypoint={(wp) => {
                  setFollowPlayerName(null);
                  centerOn(wp.x, wp.z, 2, wp.y + 1);
                  setSelectedCoord({ x: Math.floor(wp.x), y: Math.floor(wp.y), z: Math.floor(wp.z) });
                }}
                onInspectBlock={(bx, bz, by) => {
                  void triggerInspectCoord(bx, bz, by);
                }}
                onHoverWorld={setHoverWorld}
                renderRadius={renderRadius}
                onRenderRadiusChange={setRenderRadius}
              />
            </Suspense>
          ) : (
            <canvas
              ref={canvasRef}
              data-swipe-ignore="true"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={handleWheel}
              className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
            />
          )}

          {/* Top-Left Live Cursor / Camera HUD */}
          <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-1.5 z-10">
            <div className="rounded-xl border border-white/10 bg-[#0b110f]/88 backdrop-blur-md px-2.5 py-1 text-[11px] font-mono text-[#eef2f0] shadow-lg">
              {hoverWorld
                ? `X:${hoverWorld.x}${hoverWorld.y !== undefined ? ` Y:${hoverWorld.y}` : ''} Z:${hoverWorld.z} · Chunk(${blockToChunk(hoverWorld.x)},${blockToChunk(hoverWorld.z)})`
                : `${formatDimension(dimension)} · ${viewMode === '3d' ? (flyMode ? 'Spectator Fly' : '3D Orbit') : `${zoomHud}x`}`}
            </div>
            {followPlayerName && (
              <button
                type="button"
                onClick={() => setFollowPlayerName(null)}
                className="pointer-events-auto inline-flex items-center gap-1 rounded-xl border border-teal-400/40 bg-teal-950/90 px-2.5 py-1 text-[11px] font-bold text-teal-200 shadow-lg hover:bg-teal-900"
              >
                <Crosshair className="h-3 w-3 animate-pulse" />
                <span>Following {followPlayerName}</span>
                <X className="h-3 w-3 ml-0.5" />
              </button>
            )}
            {activeFocusLabel && (
              <button
                type="button"
                onClick={() => setActiveFocusLabel(null)}
                className="pointer-events-auto inline-flex items-center gap-1 rounded-xl border border-amber-400/45 bg-amber-950/90 px-2.5 py-1 text-[11px] font-bold text-amber-200 shadow-lg hover:bg-amber-900"
              >
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate max-w-[220px]">{activeFocusLabel}</span>
                <X className="h-3 w-3 ml-0.5 shrink-0" />
              </button>
            )}
          </div>

          {/* 2D Diagnostic Pill when region tile returns an error */}
          {viewMode === '2d' && tileDiagError && (
            <div className="absolute bottom-3 right-3 max-w-xs z-10 rounded-xl border border-rose-500/40 bg-rose-950/90 backdrop-blur-md px-3 py-2 text-[11px] text-rose-200 shadow-lg space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                <span>Tile Decode Notice</span>
              </div>
              <div className="text-[10.5px] opacity-90">{tileDiagError}</div>
              <button
                type="button"
                onClick={() => {
                  setTileDiagError(null);
                  tileCacheRef.current.clear();
                  scheduleDraw();
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2 py-0.5 text-[10.5px] font-bold"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Retry Tiles</span>
              </button>
            </div>
          )}

          {/* Top-Right 2D Zoom / Recenter HUD */}
          {viewMode === '2d' && (
            <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-10">
              <button
                type="button"
                onClick={() => zoomBy(1.4)}
                aria-label="Zoom in"
                className="h-9 w-9 flex items-center justify-center rounded-xl border border-white/15 bg-[#0b110f]/88 backdrop-blur-md text-[#eef2f0] hover:bg-[#172320] active:scale-95 transition-all shadow-lg"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => zoomBy(1 / 1.4)}
                aria-label="Zoom out"
                className="h-9 w-9 flex items-center justify-center rounded-xl border border-white/15 bg-[#0b110f]/88 backdrop-blur-md text-[#eef2f0] hover:bg-[#172320] active:scale-95 transition-all shadow-lg"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setFollowPlayerName(null);
                  centerOn(0, 0, 1);
                }}
                title="Center on World Spawn (0, 0)"
                aria-label="Center on origin"
                className="h-9 w-9 flex items-center justify-center rounded-xl border border-white/15 bg-[#0b110f]/88 backdrop-blur-md text-amber-300 hover:bg-[#172320] active:scale-95 transition-all shadow-lg"
              >
                <Compass className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Bottom-Left Inspected Block Card */}
          {selectedCoord && (
            <div
              className={`absolute ${viewMode === '3d' && flyMode ? 'bottom-16' : 'bottom-3'} left-3 right-3 sm:right-auto sm:max-w-sm rounded-2xl border border-white/15 bg-[#0c1412]/92 backdrop-blur-md p-3 text-xs text-[#eef2f0] shadow-2xl mc-anim-pop z-20`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-7 w-7 shrink-0 rounded-lg border border-white/20 shadow-inner"
                    style={{ backgroundColor: inspectedBlock?.color || '#2dd4bf' }}
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate flex items-center gap-1.5">
                      {inspectingBlock ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-400" />
                          <span>Inspecting block...</span>
                        </>
                      ) : (
                        <span>{inspectedBlock?.block_name || 'Selected Coordinates'}</span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-[#94a39c] truncate">
                      ({selectedCoord.x}, {inspectedBlock?.y ?? '?'}, {selectedCoord.z})
                      {inspectedBlock?.biome ? ` · ${formatBiomeId(inspectedBlock.biome)}` : ''}
                      {inspectedBlock && inspectedBlock.water_depth > 0
                        ? ` · Depth ${inspectedBlock.water_depth}m`
                        : ''}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCoord(null);
                    setInspectedBlock(null);
                  }}
                  aria-label="Close block inspector"
                  className="p-1 rounded-lg text-[#94a39c] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleCopyCoords(selectedCoord.x, inspectedBlock?.y ?? 64, selectedCoord.z)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-2.5 py-1 text-[11px] font-semibold"
                >
                  {copiedTp ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedTp ? 'Copied /tp' : 'Copy /tp'}</span>
                </button>
                {!isViewer && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setSideTab('waypoints');
                        setWpX(String(selectedCoord.x));
                        setWpY(String((inspectedBlock?.y ?? 63) + 1));
                        setWpZ(String(selectedCoord.z));
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/15 hover:bg-amber-500/25 px-2.5 py-1 text-[11px] font-semibold text-amber-200"
                    >
                      <MapPin className="h-3 w-3" />
                      <span>Pin Waypoint</span>
                    </button>
                    {serverOnline && (
                      <button
                        type="button"
                        onClick={() =>
                          onAction(
                            'cmd',
                            `tp @a ${selectedCoord.x} ${(inspectedBlock?.y ?? 63) + 1} ${selectedCoord.z}`,
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-teal-400/35 bg-teal-500/15 hover:bg-teal-500/25 px-2.5 py-1 text-[11px] font-semibold text-teal-200"
                      >
                        <Navigation className="h-3 w-3" />
                        <span>TP @a</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* Empty World Notice */}
          {exploredRegions.length === 0 && mode !== 'demo' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
              <div className="max-w-sm rounded-2xl border border-white/10 bg-[#0c1412]/90 backdrop-blur-md p-4 text-center space-y-1.5">
                <div className="text-sm font-bold text-white">No Region Files Found in {formatDimension(dimension)}</div>
                <p className="text-xs text-[#94a39c]">
                  Explore this dimension in-game or switch between Live World and Latest Backup above.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Focused Right / Bottom Map Interactions Panel (collapsible overlay in Full Screen) */}
        <div
          className={`${
            fullscreen
              ? fsDrawerOpen
                ? 'absolute top-3 right-3 bottom-3 w-[320px] max-w-[92vw] z-30 rounded-2xl border border-[#2a3530] bg-[#111614]/95 backdrop-blur-md p-3.5 overflow-y-auto shadow-2xl space-y-3'
                : 'hidden'
              : 'xl:col-span-4 space-y-3'
          }`}
        >
          {/* Sub-Panel Switcher */}
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#eceee9] dark:bg-[#0b0e0d] p-1 border border-[#d6dad2] dark:border-[#232c28]">
            {(
              [
                { id: 'players', label: 'Players', icon: Users },
                { id: 'waypoints', label: 'Waypoints', icon: MapPin },
                { id: 'layers', label: 'Layers', icon: Layers },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = sideTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSideTab(tab.id)}
                  className={`min-h-[34px] inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1 text-xs font-bold transition-all ${
                    active
                      ? 'bg-white dark:bg-[#1b2320] text-teal-700 dark:text-teal-300 shadow-xs'
                      : 'text-[#525c57] dark:text-[#94a39c]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* 1. Players & Trails Sub-Panel */}
          {sideTab === 'players' && (
            <div key="map-side-players" className="mc-anim-fade rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
                  Players &amp; Trails ({allPlayers.length})
                </h3>
                {!isViewer && Object.keys(radar?.trails ?? {}).length > 0 && (
                  <button
                    type="button"
                    onClick={() => onClearTrails('all')}
                    className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline"
                  >
                    Clear All Trails
                  </button>
                )}
              </div>

              {allPlayers.length === 0 ? (
                <p className="text-xs text-[#7a847e]">
                  No player coordinates recorded yet. Click Sync Coords while players are online.
                </p>
              ) : (
                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                  {allPlayers.map((pl) => {
                    const trailPts: TrailPoint[] = radar?.trails?.[pl.name] ?? [];
                    const distBlocks = calculateTrailDistanceBlocks(trailPts, pl.normDim);
                    const trailHidden = Boolean(hiddenTrailPlayers[pl.name]);
                    const isFollow = followPlayerName === pl.name;
                    const isFocus = highlightedPlayer === pl.name;

                    return (
                      <div
                        key={pl.uuid}
                        className={`rounded-xl border p-2.5 text-xs space-y-2 transition-all ${
                          isFocus || isFollow
                            ? 'border-teal-500 bg-teal-50/75 dark:bg-teal-500/15'
                            : 'border-[#e2e5df] dark:border-[#232c28] bg-white dark:bg-[#151b19]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (pl.normDim !== dimension) setDimension(pl.normDim);
                              setHighlightedPlayer(pl.name);
                              setFollowPlayerName(pl.name);
                              centerOn(pl.x, pl.z, undefined, pl.y + 1);
                            }}
                            className="flex items-center gap-2 min-w-0 text-left group"
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: pl.color }}
                            />
                            <span className="font-bold font-mono text-[#141816] dark:text-[#eef2f0] group-hover:text-teal-700 dark:group-hover:text-teal-300 truncate">
                              {pl.name}
                            </span>
                            {pl.online && (
                              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300">
                                LIVE
                              </span>
                            )}
                          </button>

                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c] shrink-0">
                            {formatDimension(pl.normDim)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#7a847e]">
                          <span>
                            ({Math.round(pl.x)}, {Math.round(pl.y)}, {Math.round(pl.z)})
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Route className="h-3 w-3" />
                            <span>
                              {trailPts.length} pts · {distBlocks}m
                              {trailPts.length > 0 && trailPts[trailPts.length - 1]?.t
                                ? ` · ${formatIstFromEpoch(trailPts[trailPts.length - 1].t, { includeSeconds: false, showTz: false })} IST`
                                : ''}
                            </span>
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (pl.normDim !== dimension) setDimension(pl.normDim);
                              setFollowPlayerName(isFollow ? null : pl.name);
                              setHighlightedPlayer(pl.name);
                              centerOn(pl.x, pl.z, undefined, pl.y + 1);
                            }}
                            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-all ${
                              isFollow
                                ? 'bg-amber-500 text-[#0b0e0d]'
                                : 'bg-teal-700 dark:bg-teal-500 text-white dark:text-[#0b0e0d]'
                            }`}
                          >
                            <Crosshair className="h-3 w-3" />
                            <span>{isFollow ? 'Following' : 'Track'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setHiddenTrailPlayers((prev) => ({
                                ...prev,
                                [pl.name]: !prev[pl.name],
                              }))
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-2 py-1 text-[11px] font-semibold text-[#141816] dark:text-[#eef2f0]"
                          >
                            {trailHidden ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                            <span>{trailHidden ? 'Show Trail' : 'Trail'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onInspectPlayer({
                                uuid: pl.uuid,
                                name: pl.name,
                                sync: pl.online && serverOnline,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-2 py-1 text-[11px] font-semibold text-[#141816] dark:text-[#eef2f0]"
                          >
                            <UserCheck className="h-3 w-3" />
                            <span>Inspect</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 2. Waypoints Sub-Panel */}
          {sideTab === 'waypoints' && (
            <div key="map-side-waypoints" className="mc-anim-fade rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3.5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
                Waypoints in {formatDimension(dimension)} ({dimWaypoints.length})
              </h3>

              {dimWaypoints.length === 0 ? (
                <p className="text-xs text-[#7a847e]">
                  No waypoints in this dimension yet. Tap any spot on the map to pre-fill coordinates.
                </p>
              ) : (
                <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                  {dimWaypoints.map((wp: Waypoint & { normDim: MapDimension }) => (
                    <div
                      key={`${wp.normDim}-${wp.name}`}
                      className="flex flex-wrap items-center justify-between gap-2 text-xs rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-white dark:bg-[#151b19] px-3 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setFollowPlayerName(null);
                          centerOn(wp.x, wp.z, 2, wp.y + 1);
                        }}
                        className="flex items-center gap-2 min-w-0 text-left hover:text-teal-700 dark:hover:text-teal-300"
                      >
                        <MapPin
                          className="h-3.5 w-3.5 shrink-0"
                          style={{ color: wp.color || '#f59e0b' }}
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-[#141816] dark:text-[#eef2f0] truncate">
                            {wp.name}
                          </div>
                          <div className="font-mono text-[11px] text-[#7a847e]">
                            ({wp.x}, {wp.y}, {wp.z})
                          </div>
                        </div>
                      </button>

                      {!isViewer && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={!serverOnline}
                            onClick={() => onAction('cmd', `tp @a ${wp.x} ${wp.y} ${wp.z}`)}
                            title="Teleport all online players here"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 disabled:opacity-40"
                          >
                            <Navigation className="h-3 w-3" />
                            <span>TP @a</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSaveWaypoint({ action: 'delete', name: wp.name })}
                            aria-label={`Delete waypoint ${wp.name}`}
                            className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {!isViewer && (
                <form onSubmit={handleAddWaypoint} className="pt-2 border-t border-[#e2e5df] dark:border-[#232c28] space-y-2">
                  <div className="text-[11px] font-semibold text-[#525c57] dark:text-[#94a39c]">
                    New Waypoint ({formatDimension(dimension)})
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={wpName}
                      onChange={(e) => setWpName(e.target.value)}
                      placeholder="Waypoint name..."
                      className="flex-1 min-w-0 rounded-xl bg-white dark:bg-[#151b19] border border-[#d6dad2] dark:border-[#2a3530] px-3 py-2 text-xs text-[#141816] dark:text-[#eef2f0]"
                    />
                    <input
                      type="color"
                      aria-label="Waypoint color"
                      value={wpColor}
                      onChange={(e) => setWpColor(e.target.value)}
                      className="h-9 w-10 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] p-1 cursor-pointer"
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    <input
                      type="number"
                      value={wpX}
                      onChange={(e) => setWpX(e.target.value)}
                      placeholder="X"
                      className="rounded-xl bg-white dark:bg-[#151b19] border border-[#d6dad2] dark:border-[#2a3530] px-2 py-1.5 text-xs font-mono text-[#141816] dark:text-[#eef2f0]"
                    />
                    <input
                      type="number"
                      value={wpY}
                      onChange={(e) => setWpY(e.target.value)}
                      placeholder="Y"
                      className="rounded-xl bg-white dark:bg-[#151b19] border border-[#d6dad2] dark:border-[#2a3530] px-2 py-1.5 text-xs font-mono text-[#141816] dark:text-[#eef2f0]"
                    />
                    <input
                      type="number"
                      value={wpZ}
                      onChange={(e) => setWpZ(e.target.value)}
                      placeholder="Z"
                      className="rounded-xl bg-white dark:bg-[#151b19] border border-[#d6dad2] dark:border-[#2a3530] px-2 py-1.5 text-xs font-mono text-[#141816] dark:text-[#eef2f0]"
                    />
                    <button
                      type="submit"
                      disabled={!wpName.trim() || savingWp}
                      className="mc-btn-sheen inline-flex items-center justify-center gap-1 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 px-2.5 py-1.5 text-xs font-bold text-white disabled:opacity-45"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* 3. Layers Sub-Panel */}
          {sideTab === 'layers' && (
            <div key="map-side-layers" className="mc-anim-fade rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3.5 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c] mb-1">
                Map Overlays
              </h3>
              {viewMode === '3d' && (
                <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-white dark:bg-[#151b19] p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#141816] dark:text-white">
                    <span>3D Render Distance</span>
                    <span className="font-mono text-[10.5px] text-teal-600 dark:text-teal-300">
                      {(RENDER_RADIUS_PRESETS.find((p) => p.id === renderRadius) ?? RENDER_RADIUS_PRESETS[0]).halfWindow * 2} blocks
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {RENDER_RADIUS_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setRenderRadius(p.id)}
                        className={`rounded-lg py-1 text-[11px] font-mono font-bold transition-colors ${
                          renderRadius === p.id
                            ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-[#0b0e0d]'
                            : 'bg-[#eceee9] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {[
                {
                  label: 'Player Labels',
                  hint: 'Show screen-relative name & coordinate tags on players',
                  checked: showPlayerLabels,
                  toggle: () => setShowPlayerLabels((v) => !v),
                  icon: Eye,
                },
                ...(viewMode === '3d'
                  ? [
                      {
                        label: 'Fly-Around Spectator Mode',
                        hint: 'Roam freely around the active 512×512 region (WASD + drag)',
                        checked: flyMode,
                        toggle: () => setFlyMode((v) => !v),
                        icon: Navigation,
                      },
                    ]
                  : []),
                {
                  label: 'Player Trails',
                  hint: 'Color-coded movement breadcrumb paths',
                  checked: showTrails,
                  toggle: () => setShowTrails((v) => !v),
                  icon: Route,
                },
                {
                  label: 'Waypoints',
                  hint: 'Saved server location pins',
                  checked: showWaypoints,
                  toggle: () => setShowWaypoints((v) => !v),
                  icon: MapPin,
                },
                {
                  label: 'Beds & Deaths',
                  hint: 'Respawn bed & last death coordinates from NBT',
                  checked: showBedsDeaths,
                  toggle: () => setShowBedsDeaths((v) => !v),
                  icon: Skull,
                },
                {
                  label: 'Chunk & Block Grid',
                  hint: 'Region borders, 16x16 chunks & 1x1 pixels at 8x+',
                  checked: showGrid,
                  toggle: () => setShowGrid((v) => !v),
                  icon: Grid3X3,
                },
                {
                  label: 'Offline Players',
                  hint: 'Show last saved positions of offline members',
                  checked: showOfflinePlayers,
                  toggle: () => setShowOfflinePlayers((v) => !v),
                  icon: Users,
                },
                ...(!isViewer
                  ? [
                      {
                        label: 'Ledger Grief Pins',
                        hint: 'Plot recent block & chest audit logs on map',
                        checked: showLedgerPins,
                        toggle: () => setShowLedgerPins((v) => !v),
                        icon: Flame,
                      },
                    ]
                  : []),
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    role="switch"
                    aria-checked={item.checked}
                    onClick={item.toggle}
                    className={`w-full text-left flex items-center justify-between gap-3 rounded-xl border p-2.5 transition-colors ${
                      item.checked
                        ? 'border-teal-600/35 bg-teal-50/70 dark:bg-teal-500/10'
                        : 'border-[#e2e5df] dark:border-[#232c28] bg-white dark:bg-[#151b19]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Icon className="h-4 w-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#141816] dark:text-white">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-[#525c57] dark:text-[#94a39c]">
                          {item.hint}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors ${
                        item.checked ? 'bg-teal-700 dark:bg-teal-500' : 'bg-[#cfd4cb] dark:bg-[#2a3530]'
                      }`}
                    >
                      <span
                        className={`block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                          item.checked ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );

  if (fullscreen && typeof document !== 'undefined') {
    return createPortal(mapShell, document.body);
  }
  return mapShell;
};

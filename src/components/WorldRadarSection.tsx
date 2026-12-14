import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Check,
  Compass,
  Crosshair,
  ExternalLink,
  Globe,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  Navigation,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { ActionName, RadarPlayer, RadarResponse, Waypoint } from '../types/server';
import {
  buildChunkbaseUrl,
  buildMcSeedMapUrl,
  buildWkdExplorerUrl,
  formatDimension,
} from '../utils/playerFormat';

interface WorldRadarSectionProps {
  radar: RadarResponse | null;
  loading: boolean;
  serverOnline: boolean;
  isViewer: boolean;
  onRefresh: (syncLive: boolean, silent?: boolean) => void;
  onSaveWaypoint: (payload: {
    action: 'add' | 'delete';
    name: string;
    dimension?: string;
    x?: number;
    y?: number;
    z?: number;
    color?: string;
  }) => Promise<void> | void;
  onAction: (action: ActionName, cmd?: string) => Promise<void> | void;
}

const DIMENSIONS = ['overworld', 'the_nether', 'the_end'] as const;
const ZOOM_PRESETS = [0.25, 0.5, 1, 2, 4] as const;
const SEED_STORAGE_KEY = 'mc263_world_seed_override_v1';

interface FocusTarget {
  kind: 'player' | 'waypoint';
  key: string;
  name: string;
  dimension: string;
  x: number;
  y?: number;
  z: number;
}

export const WorldRadarSection: React.FC<WorldRadarSectionProps> = ({
  radar,
  loading,
  serverOnline,
  isViewer,
  onRefresh,
  onSaveWaypoint,
  onAction,
}) => {
  const [mapMode, setMapMode] = useState<'wkd' | 'mcseedmap' | 'overlay'>('wkd');
  const [dimension, setDimension] = useState<string>('overworld');
  const [rangeBlocks, setRangeBlocks] = useState<number>(600);
  const [panOffset, setPanOffset] = useState<{ x: number; z: number }>({ x: 0, z: 0 });
  const [iframeZoom, setIframeZoom] = useState<number>(0.5);
  const [wkd3dMode, setWkd3dMode] = useState<boolean>(false);
  const [followPinned, setFollowPinned] = useState<boolean>(true);
  const [autoSyncLive, setAutoSyncLive] = useState<boolean>(true);
  const [expandedMap, setExpandedMap] = useState(false);
  const [seedOverride, setSeedOverride] = useState<string>(() => {
    try {
      return localStorage.getItem(SEED_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [seedInput, setSeedInput] = useState<string>(() => {
    try {
      return localStorage.getItem(SEED_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [seedSavedFlash, setSeedSavedFlash] = useState(false);
  const [focusTarget, setFocusTarget] = useState<FocusTarget | null>(null);

  const [wpName, setWpName] = useState('');
  const [wpX, setWpX] = useState('0');
  const [wpY, setWpY] = useState('64');
  const [wpZ, setWpZ] = useState('0');
  const [savingWp, setSavingWp] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ active: boolean; moved: boolean; lastX: number; lastY: number }>({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
  });

  const detectedSeed = (radar?.seed || '').trim();
  const effectiveSeed = (seedOverride.trim() || detectedSeed).trim();

  useEffect(() => {
    if (!seedOverride.trim() && detectedSeed) {
      setSeedInput(detectedSeed);
    }
  }, [detectedSeed, seedOverride]);

  const allPlayers = useMemo(() => radar?.players ?? [], [radar?.players]);
  const allWaypoints = useMemo(() => radar?.waypoints ?? [], [radar?.waypoints]);

  const dimPlayers = useMemo(
    () => allPlayers.filter((p) => p.dimension === dimension),
    [allPlayers, dimension],
  );
  const dimWaypoints = useMemo(
    () => allWaypoints.filter((w) => w.dimension === dimension),
    [allWaypoints, dimension],
  );

  // Periodic live coordinate refresh while World Map is actively open
  useEffect(() => {
    if (!autoSyncLive) return;
    const id = window.setInterval(() => {
      onRefresh(serverOnline && !isViewer, true);
    }, 20000);
    return () => window.clearInterval(id);
  }, [autoSyncLive, serverOnline, isViewer, onRefresh]);

  // Initial auto-focus + keep pinned player/waypoint synchronized whenever radar updates
  useEffect(() => {
    if (!focusTarget) {
      const first = allPlayers.find((p) => p.online) ?? allPlayers[0];
      if (first) {
        setDimension(first.dimension);
        setFocusTarget({
          kind: 'player',
          key: first.uuid || first.name,
          name: first.name,
          dimension: first.dimension,
          x: first.x,
          y: first.y,
          z: first.z,
        });
        setPanOffset({ x: first.x, z: first.z });
      }
      return;
    }

    if (focusTarget.kind === 'player') {
      const latest = allPlayers.find(
        (p) => (p.uuid && p.uuid === focusTarget.key) || p.name === focusTarget.name,
      );
      if (
        latest &&
        (latest.x !== focusTarget.x ||
          latest.y !== focusTarget.y ||
          latest.z !== focusTarget.z ||
          latest.dimension !== focusTarget.dimension)
      ) {
        setFocusTarget({
          kind: 'player',
          key: latest.uuid || latest.name,
          name: latest.name,
          dimension: latest.dimension,
          x: latest.x,
          y: latest.y,
          z: latest.z,
        });
        if (followPinned) {
          setDimension(latest.dimension);
          setPanOffset({ x: latest.x, z: latest.z });
        }
      }
    } else {
      const latestWp = allWaypoints.find(
        (w) => `${w.dimension}:${w.name}` === focusTarget.key || w.name === focusTarget.name,
      );
      if (
        latestWp &&
        (latestWp.x !== focusTarget.x ||
          latestWp.y !== focusTarget.y ||
          latestWp.z !== focusTarget.z ||
          latestWp.dimension !== focusTarget.dimension)
      ) {
        setFocusTarget({
          kind: 'waypoint',
          key: `${latestWp.dimension}:${latestWp.name}`,
          name: latestWp.name,
          dimension: latestWp.dimension,
          x: latestWp.x,
          y: latestWp.y,
          z: latestWp.z,
        });
        if (followPinned) {
          setDimension(latestWp.dimension);
          setPanOffset({ x: latestWp.x, z: latestWp.z });
        }
      }
    }
  }, [allPlayers, allWaypoints, focusTarget, followPinned]);

  // Attach non-passive wheel listener to overlay canvas so page doesn't scroll
  useEffect(() => {
    const canvas = canvasRef.current;
    if (mapMode !== 'overlay' || !canvas) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      setRangeBlocks((r) => Math.max(80, Math.min(8000, r + (e.deltaY > 0 ? 80 : -80))));
    };
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheel);
  }, [mapMode]);

  const pinInActiveDim = focusTarget && focusTarget.dimension === dimension ? focusTarget : null;
  const focusX = Math.round(pinInActiveDim?.x ?? panOffset.x ?? 0);
  const focusZ = Math.round(pinInActiveDim?.z ?? panOffset.z ?? 0);
  const focusY = pinInActiveDim?.y;

  const mapUrlOpts = useMemo(
    () => ({
      seed: effectiveSeed,
      dimension,
      x: focusX,
      y: focusY,
      z: focusZ,
      zoom: iframeZoom,
      pinSelected: Boolean(pinInActiveDim),
      view3d: wkd3dMode,
    }),
    [effectiveSeed, dimension, focusX, focusY, focusZ, iframeZoom, pinInActiveDim, wkd3dMode],
  );

  const wkdUrl = useMemo(() => buildWkdExplorerUrl(mapUrlOpts), [mapUrlOpts]);
  const mcSeedMapUrl = useMemo(() => buildMcSeedMapUrl(mapUrlOpts), [mapUrlOpts]);
  const chunkbaseUrl = useMemo(() => buildChunkbaseUrl(mapUrlOpts), [mapUrlOpts]);

  // Zoomable & pannable player coordinate overlay
  useEffect(() => {
    if (mapMode !== 'overlay') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    const size = 520;
    if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size / 2;
    const cy = size / 2;
    const radiusPx = 220;

    ctx.fillStyle = '#0f1413';
    ctx.fillRect(0, 0, size, size);

    const worldToPx = (wx: number, wz: number) => ({
      px: cx + ((wx - panOffset.x) / rangeBlocks) * radiusPx,
      pz: cy + ((wz - panOffset.z) / rangeBlocks) * radiusPx,
    });

    // Subtle chunk/region grid
    if (rangeBlocks <= 2400) {
      const step = rangeBlocks <= 300 ? 16 : rangeBlocks <= 900 ? 64 : 128;
      ctx.strokeStyle = 'rgba(43, 60, 54, 0.45)';
      ctx.lineWidth = 0.75;
      const minX = Math.floor((panOffset.x - rangeBlocks * 1.25) / step) * step;
      const maxX = Math.ceil((panOffset.x + rangeBlocks * 1.25) / step) * step;
      const minZ = Math.floor((panOffset.z - rangeBlocks * 1.25) / step) * step;
      const maxZ = Math.ceil((panOffset.z + rangeBlocks * 1.25) / step) * step;
      for (let gx = minX; gx <= maxX; gx += step) {
        const { px } = worldToPx(gx, 0);
        if (px >= 0 && px <= size) {
          ctx.beginPath();
          ctx.moveTo(px, 0);
          ctx.lineTo(px, size);
          ctx.stroke();
        }
      }
      for (let gz = minZ; gz <= maxZ; gz += step) {
        const { pz } = worldToPx(0, gz);
        if (pz >= 0 && pz <= size) {
          ctx.beginPath();
          ctx.moveTo(0, pz);
          ctx.lineTo(size, pz);
          ctx.stroke();
        }
      }
    }

    // Distance rings & origin axes
    const origin = worldToPx(0, 0);
    ctx.strokeStyle = '#1f2b27';
    ctx.lineWidth = 1;
    for (const frac of [0.25, 0.5, 0.75, 1]) {
      ctx.beginPath();
      ctx.arc(origin.px, origin.pz, radiusPx * frac, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = '#2b3c36';
    ctx.beginPath();
    ctx.moveTo(0, origin.pz);
    ctx.lineTo(size, origin.pz);
    ctx.moveTo(origin.px, 0);
    ctx.lineTo(origin.px, size);
    ctx.stroke();

    // Cardinal direction labels
    ctx.fillStyle = '#6b7d75';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('N (-Z)', cx - 22, 16);
    ctx.fillText('S (+Z)', cx - 22, size - 8);
    ctx.fillText('W', 10, cy + 4);
    ctx.fillText('E', size - 18, cy + 4);
    ctx.fillText(
      `Center: (${Math.round(panOffset.x)}, ${Math.round(panOffset.z)}) · ±${rangeBlocks}m · ${formatDimension(dimension)}`,
      12,
      32,
    );

    // Draw waypoints
    for (const wp of dimWaypoints) {
      const { px, pz } = worldToPx(wp.x, wp.z);
      if (px < -24 || px > size + 24 || pz < -24 || pz > size + 24) continue;
      const isFocused = focusTarget?.kind === 'waypoint' && focusTarget.name === wp.name;
      if (isFocused) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, pz, 12, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = wp.color || '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(px, pz - 7);
      ctx.lineTo(px + 7, pz);
      ctx.lineTo(px, pz + 7);
      ctx.lineTo(px - 7, pz);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#fcd34d';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`${wp.name} (${Math.round(wp.x)},${Math.round(wp.z)})`, px + 10, pz + 4);
    }

    // Draw players
    for (const pl of dimPlayers) {
      const { px, pz } = worldToPx(pl.x, pl.z);
      if (px < -24 || px > size + 24 || pz < -24 || pz > size + 24) continue;
      const isFocused = focusTarget?.kind === 'player' && focusTarget.name === pl.name;
      if (isFocused) {
        ctx.strokeStyle = '#14b8a6';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(px, pz, 12, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = pl.online ? '#10b981' : '#94a3b8';
      ctx.beginPath();
      ctx.arc(px, pz, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = pl.online ? '#eef2f0' : '#cbd5e1';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`${pl.name} (${Math.round(pl.x)},${Math.round(pl.z)})`, px + 10, pz - 4);
    }
  }, [mapMode, dimension, dimPlayers, dimWaypoints, rangeBlocks, panOffset, focusTarget]);

  const handleSaveSeedOverride = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = seedInput.trim();
    setSeedOverride(cleaned);
    try {
      if (cleaned) localStorage.setItem(SEED_STORAGE_KEY, cleaned);
      else localStorage.removeItem(SEED_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    setSeedSavedFlash(true);
    setTimeout(() => setSeedSavedFlash(false), 1800);
  };

  const handleClearSeedOverride = () => {
    setSeedOverride('');
    setSeedInput(detectedSeed);
    try {
      localStorage.removeItem(SEED_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const focusOnMap = (target: FocusTarget) => {
    setDimension(target.dimension);
    setFocusTarget(target);
    setPanOffset({ x: target.x, z: target.z });
  };

  const handleSwitchDimension = (nextDim: string) => {
    setDimension(nextDim);
    const dimPl = allPlayers.find((p) => p.dimension === nextDim && p.online)
      ?? allPlayers.find((p) => p.dimension === nextDim);
    if (dimPl) {
      setFocusTarget({
        kind: 'player',
        key: dimPl.uuid || dimPl.name,
        name: dimPl.name,
        dimension: dimPl.dimension,
        x: dimPl.x,
        y: dimPl.y,
        z: dimPl.z,
      });
      setPanOffset({ x: dimPl.x, z: dimPl.z });
      return;
    }
    const dimWp = allWaypoints.find((w) => w.dimension === nextDim);
    if (dimWp) {
      setFocusTarget({
        kind: 'waypoint',
        key: `${dimWp.dimension}:${dimWp.name}`,
        name: dimWp.name,
        dimension: dimWp.dimension,
        x: dimWp.x,
        y: dimWp.y,
        z: dimWp.z,
      });
      setPanOffset({ x: dimWp.x, z: dimWp.z });
      return;
    }
    setPanOffset({ x: 0, z: 0 });
  };

  const handleCanvasClickPick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cssSize = 520;
    const clickX = ((e.clientX - rect.left) / rect.width) * cssSize;
    const clickZ = ((e.clientY - rect.top) / rect.height) * cssSize;
    const cx = cssSize / 2;
    const cy = cssSize / 2;
    const radiusPx = 220;

    for (const pl of dimPlayers) {
      const px = cx + ((pl.x - panOffset.x) / rangeBlocks) * radiusPx;
      const pz = cy + ((pl.z - panOffset.z) / rangeBlocks) * radiusPx;
      if (Math.hypot(px - clickX, pz - clickZ) <= 15) {
        focusOnMap({
          kind: 'player',
          key: pl.uuid || pl.name,
          name: pl.name,
          dimension: pl.dimension,
          x: pl.x,
          y: pl.y,
          z: pl.z,
        });
        return;
      }
    }
    for (const wp of dimWaypoints) {
      const px = cx + ((wp.x - panOffset.x) / rangeBlocks) * radiusPx;
      const pz = cy + ((wp.z - panOffset.z) / rangeBlocks) * radiusPx;
      if (Math.hypot(px - clickX, pz - clickZ) <= 15) {
        focusOnMap({
          kind: 'waypoint',
          key: `${wp.dimension}:${wp.name}`,
          name: wp.name,
          dimension: wp.dimension,
          x: wp.x,
          y: wp.y,
          z: wp.z,
        });
        return;
      }
    }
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
      });
      setWpName('');
    } finally {
      setSavingWp(false);
    }
  };

  const activeIframeUrl = mapMode === 'wkd' ? wkdUrl : mcSeedMapUrl;

  return (
    <section className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Globe className="h-4.5 w-4.5 text-teal-700 dark:text-teal-400" />
          <div>
            <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
              World Map &amp; Player Login Explorer
            </h2>
            <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
              Live WKD.gg World Explorer (2D &amp; 3D), MCSeedMap 26.3, and interactive coordinate radar.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoSyncLive((v) => !v)}
            aria-pressed={autoSyncLive}
            title="Automatically sync coordinates every 20 seconds while World Map is open"
            className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              autoSyncLive
                ? 'border-emerald-400/60 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c]'
            }`}
          >
            <Radio className={`h-3.5 w-3.5 ${autoSyncLive ? 'animate-pulse' : ''}`} />
            <span>Auto 20s: {autoSyncLive ? 'ON' : 'OFF'}</span>
          </button>
          <button
            type="button"
            onClick={() => setExpandedMap((v) => !v)}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-3 py-1.5 text-xs font-semibold text-[#141816] dark:text-[#eef2f0]"
          >
            {expandedMap ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span>{expandedMap ? 'Split View' : 'Wide Map'}</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => onRefresh(serverOnline && !isViewer)}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-teal-200 dark:border-teal-500/30 bg-teal-50 dark:bg-teal-500/15 px-3.5 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{serverOnline && !isViewer ? 'Sync Coords' : 'Refresh Map'}</span>
          </button>
        </div>
      </div>

      {/* Controls Bar: Map Engine Switcher, Dimension, Seed Input, External Shortcuts */}
      <div className="px-4 sm:px-5 py-3 border-b border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-[#eceee9] dark:bg-[#0b0e0d] p-1 border border-[#d6dad2] dark:border-[#232c28]">
            {(
              [
                { id: 'wkd', label: 'WKD.gg Explorer (Iframe)' },
                { id: 'mcseedmap', label: 'MCSeedMap 26.3 (Iframe)' },
                { id: 'overlay', label: 'All-Players Grid' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMapMode(m.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  mapMode === m.id
                    ? 'bg-white dark:bg-[#1b2320] text-teal-700 dark:text-teal-300 shadow-xs'
                    : 'text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-xl bg-[#eceee9] dark:bg-[#0b0e0d] p-1 border border-[#d6dad2] dark:border-[#232c28]">
            {DIMENSIONS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleSwitchDimension(d)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  dimension === d
                    ? 'bg-white dark:bg-[#1b2320] text-teal-700 dark:text-teal-300 shadow-xs'
                    : 'text-[#525c57] dark:text-[#94a39c]'
                }`}
              >
                {formatDimension(d)}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSaveSeedOverride} className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-semibold text-[#525c57] dark:text-[#94a39c]" htmlFor="world-seed-input">
            Seed:
          </label>
          <input
            id="world-seed-input"
            type="text"
            value={seedInput}
            onChange={(e) => setSeedInput(e.target.value)}
            placeholder={detectedSeed || 'Auto-detect or enter seed...'}
            className="w-44 min-h-[34px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-2.5 py-1 text-xs font-mono text-[#141816] dark:text-[#eef2f0]"
          />
          <button
            type="submit"
            className="min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] px-2.5 py-1 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:border-teal-500"
          >
            {seedSavedFlash ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : 'Apply'}
          </button>
          {seedOverride && (
            <button
              type="button"
              onClick={handleClearSeedOverride}
              title="Reset back to server auto-detected seed"
              className="min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] px-2 py-1 text-xs font-semibold text-[#525c57] dark:text-[#94a39c] hover:text-rose-500"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
          {!effectiveSeed && !isViewer && serverOnline && (
            <button
              type="button"
              onClick={async () => {
                await onAction('cmd', 'seed');
                setTimeout(() => onRefresh(true), 900);
              }}
              className="min-h-[34px] rounded-xl bg-teal-700 text-white px-2.5 py-1 text-xs font-bold hover:bg-teal-800"
            >
              Get /seed
            </button>
          )}
          <a
            href={chunkbaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] px-2.5 py-1 text-xs font-semibold text-[#525c57] dark:text-[#94a39c] hover:text-teal-700"
            title="Chunkbase blocks iframe embedding, so open directly in a new tab"
          >
            <span>Chunkbase</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={activeIframeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] px-2.5 py-1 text-xs font-semibold text-[#525c57] dark:text-[#94a39c] hover:text-teal-700"
          >
            <span>Open {mapMode === 'mcseedmap' ? 'MCSeedMap' : 'WKD'}</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </form>
      </div>

      {/* Main Layout */}
      <div className={`p-4 sm:p-5 grid grid-cols-1 ${expandedMap ? '' : 'xl:grid-cols-12'} gap-5 items-start`}>
        {/* Map Viewport */}
        <div className={`${expandedMap ? '' : 'xl:col-span-8'} space-y-3`}>
          {mapMode === 'overlay' ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#525c57] dark:text-[#94a39c]">
                <span>Drag to pan · Scroll to zoom · Click any dot or diamond to pin</span>
                <div className="flex flex-wrap items-center gap-2 font-mono">
                  <button
                    type="button"
                    onClick={() => setFollowPinned((v) => !v)}
                    aria-pressed={followPinned}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                      followPinned
                        ? 'border-teal-500/60 bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300'
                        : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320]'
                    }`}
                  >
                    Follow Pin: {followPinned ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPanOffset({ x: 0, z: 0 })}
                    className="rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-2 py-1 text-[11px] font-semibold text-[#141816] dark:text-[#eef2f0]"
                  >
                    Center (0,0)
                  </button>
                  <span>±{rangeBlocks}m</span>
                  <input
                    type="range"
                    min={80}
                    max={6000}
                    step={40}
                    value={rangeBlocks}
                    onChange={(e) => setRangeBlocks(Number(e.target.value))}
                    aria-label="Map zoom range"
                    className="w-28 accent-teal-600"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-[#232c28] overflow-hidden bg-[#0f1413] flex justify-center">
                <canvas
                  ref={canvasRef}
                  style={{ width: 520, height: 520 }}
                  onMouseDown={(e) => {
                    dragRef.current = { active: true, moved: false, lastX: e.clientX, lastY: e.clientY };
                  }}
                  onMouseMove={(e) => {
                    if (!dragRef.current.active) return;
                    const dx = e.clientX - dragRef.current.lastX;
                    const dy = e.clientY - dragRef.current.lastY;
                    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
                      dragRef.current.moved = true;
                    }
                    dragRef.current.lastX = e.clientX;
                    dragRef.current.lastY = e.clientY;
                    const scale = rangeBlocks / 220;
                    setPanOffset((prev) => ({
                      x: prev.x - dx * scale,
                      z: prev.z - dy * scale,
                    }));
                  }}
                  onMouseUp={(e) => {
                    const wasMoved = dragRef.current.moved;
                    dragRef.current.active = false;
                    if (!wasMoved) {
                      handleCanvasClickPick(e);
                    }
                  }}
                  onMouseLeave={() => {
                    dragRef.current.active = false;
                  }}
                  className="w-full max-w-[540px] aspect-square block cursor-grab active:cursor-grabbing"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#525c57] dark:text-[#94a39c]">
                <div className="flex items-center gap-2">
                  <Compass className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                  <span>
                    {pinInActiveDim ? (
                      <>
                        Pinned on <strong className="text-[#141816] dark:text-white">{pinInActiveDim.name}</strong> at{' '}
                        <code className="font-mono">({focusX}, {focusZ})</code>
                      </>
                    ) : (
                      `Viewing ${formatDimension(dimension)} at (${focusX}, ${focusZ}) — click Pin on any player`
                    )}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 font-mono">
                  {mapMode === 'wkd' && (
                    <button
                      type="button"
                      onClick={() => setWkd3dMode((v) => !v)}
                      aria-pressed={wkd3dMode}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-sans font-bold transition-colors ${
                        wkd3dMode
                          ? 'border-purple-500 bg-purple-600 text-white'
                          : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c]'
                      }`}
                    >
                      {wkd3dMode ? <Box className="h-3 w-3" /> : <Layers className="h-3 w-3" />}
                      <span>{wkd3dMode ? '3D Terrain' : '2D Biomes'}</span>
                    </button>
                  )}

                  <div className="inline-flex rounded-lg bg-[#eceee9] dark:bg-[#0b0e0d] p-0.5 border border-[#d6dad2] dark:border-[#232c28]">
                    {ZOOM_PRESETS.map((zVal) => (
                      <button
                        key={zVal}
                        type="button"
                        onClick={() => setIframeZoom(zVal)}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors ${
                          iframeZoom === zVal
                            ? 'bg-white dark:bg-[#1b2320] text-teal-700 dark:text-teal-300 shadow-xs'
                            : 'text-[#525c57] dark:text-[#94a39c]'
                        }`}
                      >
                        {zVal}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {!effectiveSeed && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                  World seed not detected yet — previewing coordinates on seed <code className="font-mono font-bold">0</code>. Click <strong>Sync Coords</strong> or <strong>Get /seed</strong> (while online) or paste your numeric seed above.
                </div>
              )}

              <div className="rounded-2xl border border-[#232c28] overflow-hidden bg-[#0f1413]">
                <iframe
                  key={activeIframeUrl}
                  src={activeIframeUrl}
                  title={mapMode === 'wkd' ? 'WKD.gg Minecraft World Explorer' : 'MCSeedMap World Viewer'}
                  className={`w-full border-0 ${expandedMap ? 'h-[640px]' : 'h-[480px] sm:h-[560px]'}`}
                  allow="fullscreen"
                  loading="lazy"
                />
              </div>
            </div>
          )}
        </div>

        {/* Side Column: Player Login Positions & Saved Waypoints */}
        <div className={`${expandedMap ? '' : 'xl:col-span-4'} space-y-4`}>
          <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
                Player Login Locations ({allPlayers.length})
              </h3>
              {radar?.seed && (
                <span className="text-[10px] font-mono text-teal-700 dark:text-teal-400">
                  Seed: {radar.seed}
                </span>
              )}
            </div>
            {allPlayers.length === 0 ? (
              <p className="text-xs text-[#7a847e]">
                No saved player positions found yet. Click Sync Coords while players are online.
              </p>
            ) : (
              <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                {allPlayers.map((pl: RadarPlayer) => {
                  const isFocused = focusTarget?.kind === 'player' && focusTarget.name === pl.name;
                  return (
                    <div
                      key={pl.uuid}
                      className={`rounded-lg border px-3 py-2 text-xs transition-colors ${
                        isFocused
                          ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-500/15'
                          : 'border-[#e2e5df] dark:border-[#232c28] bg-white dark:bg-[#151b19]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`h-2 w-2 rounded-full shrink-0 ${
                              pl.online ? 'bg-emerald-500' : 'bg-[#94a39c]'
                            }`}
                          />
                          <span className="font-bold font-mono text-[#141816] dark:text-[#eef2f0] truncate">
                            {pl.name}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c]">
                            {formatDimension(pl.dimension)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            focusOnMap({
                              kind: 'player',
                              key: pl.uuid || pl.name,
                              name: pl.name,
                              dimension: pl.dimension,
                              x: pl.x,
                              y: pl.y,
                              z: pl.z,
                            })
                          }
                          className="shrink-0 inline-flex items-center gap-1 rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:text-[#0b0e0d] px-2 py-1 text-[11px] font-bold text-white"
                        >
                          <Crosshair className="h-3 w-3" />
                          <span>Pin</span>
                        </button>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#7a847e]">
                        <span>
                          ({pl.x}, {pl.y}, {pl.z})
                        </span>
                        <div className="flex items-center gap-2">
                          {pl.last_seen && <span>{pl.last_seen}</span>}
                          {!isViewer && (
                            <button
                              type="button"
                              onClick={() => {
                                setDimension(pl.dimension);
                                setWpX(String(Math.round(pl.x)));
                                setWpY(String(Math.round(pl.y)));
                                setWpZ(String(Math.round(pl.z)));
                              }}
                              className="text-teal-700 dark:text-teal-400 hover:underline font-sans font-semibold"
                            >
                              Use for WP
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Saved Waypoints */}
          <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3.5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
              Waypoints in {formatDimension(dimension)} ({dimWaypoints.length})
            </h3>

            {dimWaypoints.length === 0 ? (
              <p className="text-xs text-[#7a847e]">No waypoints saved in this dimension yet.</p>
            ) : (
              <div className="space-y-2">
                {dimWaypoints.map((wp: Waypoint) => (
                  <div
                    key={`${wp.dimension}-${wp.name}`}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs rounded-lg bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        focusOnMap({
                          kind: 'waypoint',
                          key: `${wp.dimension}:${wp.name}`,
                          name: wp.name,
                          dimension: wp.dimension,
                          x: wp.x,
                          y: wp.y,
                          z: wp.z,
                        })
                      }
                      className="flex items-center gap-2 min-w-0 text-left hover:text-teal-600"
                    >
                      <MapPin className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                      <span className="font-bold text-[#141816] dark:text-[#eef2f0]">{wp.name}</span>
                      <span className="font-mono text-[#7a847e]">
                        ({wp.x}, {wp.y}, {wp.z})
                      </span>
                    </button>
                    {!isViewer && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!serverOnline}
                          onClick={() => onAction('cmd', `tp @a ${wp.x} ${wp.y} ${wp.z}`)}
                          title="Teleport all online players here"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 disabled:opacity-40"
                        >
                          <Navigation className="h-3 w-3" />
                          <span>TP @a</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSaveWaypoint({ action: 'delete', name: wp.name })}
                          aria-label={`Delete waypoint ${wp.name}`}
                          className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15"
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
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    value={wpName}
                    onChange={(e) => setWpName(e.target.value)}
                    placeholder="Waypoint name"
                    className="sm:col-span-4 rounded-xl bg-white dark:bg-[#151b19] border border-[#d6dad2] dark:border-[#2a3530] px-3 py-2 text-xs text-[#141816] dark:text-[#eef2f0]"
                  />
                  <input
                    type="number"
                    value={wpX}
                    onChange={(e) => setWpX(e.target.value)}
                    placeholder="X"
                    className="rounded-xl bg-white dark:bg-[#151b19] border border-[#d6dad2] dark:border-[#2a3530] px-2.5 py-2 text-xs font-mono text-[#141816] dark:text-[#eef2f0]"
                  />
                  <input
                    type="number"
                    value={wpY}
                    onChange={(e) => setWpY(e.target.value)}
                    placeholder="Y"
                    className="rounded-xl bg-white dark:bg-[#151b19] border border-[#d6dad2] dark:border-[#2a3530] px-2.5 py-2 text-xs font-mono text-[#141816] dark:text-[#eef2f0]"
                  />
                  <input
                    type="number"
                    value={wpZ}
                    onChange={(e) => setWpZ(e.target.value)}
                    placeholder="Z"
                    className="rounded-xl bg-white dark:bg-[#151b19] border border-[#d6dad2] dark:border-[#2a3530] px-2.5 py-2 text-xs font-mono text-[#141816] dark:text-[#eef2f0]"
                  />
                  <button
                    type="submit"
                    disabled={!wpName.trim() || savingWp}
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-45"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Save</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

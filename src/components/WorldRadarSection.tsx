import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Compass,
  Crosshair,
  ExternalLink,
  Globe,
  MapPin,
  Maximize2,
  Minimize2,
  Navigation,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { ActionName, RadarPlayer, RadarResponse, Waypoint } from '../types/server';
import { formatDimension } from '../utils/playerFormat';

interface WorldRadarSectionProps {
  radar: RadarResponse | null;
  loading: boolean;
  serverOnline: boolean;
  isViewer: boolean;
  onRefresh: (syncLive: boolean) => void;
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
const SEED_STORAGE_KEY = 'mc263_world_seed_override_v1';

interface FocusTarget {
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
  const [iframeZoom, setIframeZoom] = useState<number>(1.5);
  const [expandedMap, setExpandedMap] = useState(false);
  const [seedOverride, setSeedOverride] = useState<string>(() => {
    try {
      return localStorage.getItem(SEED_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [seedInput, setSeedInput] = useState<string>('');
  const [seedSavedFlash, setSeedSavedFlash] = useState(false);
  const [focusTarget, setFocusTarget] = useState<FocusTarget | null>(null);

  const [wpName, setWpName] = useState('');
  const [wpX, setWpX] = useState('0');
  const [wpY, setWpY] = useState('64');
  const [wpZ, setWpZ] = useState('0');
  const [savingWp, setSavingWp] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  const effectiveSeed = (seedOverride.trim() || radar?.seed || '').trim();

  useEffect(() => {
    if (!seedInput && effectiveSeed) {
      setSeedInput(effectiveSeed);
    }
  }, [effectiveSeed, seedInput]);

  const dimPlayers = useMemo(
    () => (radar?.players ?? []).filter((p) => p.dimension === dimension),
    [radar?.players, dimension],
  );
  const allPlayers = useMemo(() => radar?.players ?? [], [radar?.players]);
  const dimWaypoints = useMemo(
    () => (radar?.waypoints ?? []).filter((w) => w.dimension === dimension),
    [radar?.waypoints, dimension],
  );

  // Auto-focus first online or first known player on initial load so map opens at real activity
  useEffect(() => {
    if (focusTarget || allPlayers.length === 0) return;
    const first = allPlayers.find((p) => p.online) ?? allPlayers[0];
    if (first) {
      setDimension(first.dimension);
      setFocusTarget({
        name: first.name,
        dimension: first.dimension,
        x: first.x,
        y: first.y,
        z: first.z,
      });
    }
  }, [allPlayers, focusTarget]);

  const focusX = Math.round(focusTarget?.x ?? 0);
  const focusZ = Math.round(focusTarget?.z ?? 0);
  const wkdDimId = dimension === 'the_nether' ? -1 : dimension === 'the_end' ? 1 : 0;
  const chunkbaseDim = dimension === 'the_nether' ? 'nether' : dimension === 'the_end' ? 'end' : 'overworld';

  const wkdUrl = useMemo(() => {
    const qp = new URLSearchParams();
    if (effectiveSeed && /^-?\d+$/.test(effectiveSeed)) {
      qp.set('seed', effectiveSeed);
    }
    qp.set('edition', 'java');
    qp.set('version', '26.3');
    qp.set('dimension', String(wkdDimId));
    qp.set('x', String(focusX));
    qp.set('z', String(focusZ));
    qp.set('zoom', String(iframeZoom));
    if (focusTarget) {
      qp.set('px', String(focusX));
      qp.set('pz', String(focusZ));
      if (focusTarget.y !== undefined) {
        qp.set('py', String(Math.round(focusTarget.y)));
      }
    }
    return `https://wkd.gg/minecraft/world-explorer/?${qp.toString()}`;
  }, [effectiveSeed, wkdDimId, focusX, focusZ, iframeZoom, focusTarget]);

  const mcSeedMapUrl = useMemo(() => {
    const sPart = effectiveSeed && /^-?\d+$/.test(effectiveSeed) ? effectiveSeed : '0';
    return `https://mcseedmap.net/1.21.5-Java/${encodeURIComponent(sPart)}?x=${focusX}&z=${focusZ}`;
  }, [effectiveSeed, focusX, focusZ]);

  const chunkbaseUrl = useMemo(() => {
    const sPart = effectiveSeed && /^-?\d+$/.test(effectiveSeed) ? `seed=${encodeURIComponent(effectiveSeed)}&` : '';
    return `https://www.chunkbase.com/apps/seed-map#${sPart}platform=java_1_21&dimension=${chunkbaseDim}&x=${focusX}&z=${focusZ}&zoom=1`;
  }, [effectiveSeed, chunkbaseDim, focusX, focusZ]);

  // Zoomable & pannable player coordinate overlay
  useEffect(() => {
    if (mapMode !== 'overlay') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 500;
    const cx = size / 2;
    const cy = size / 2;
    const radiusPx = 215;

    ctx.fillStyle = '#0f1413';
    ctx.fillRect(0, 0, size, size);

    const worldToPx = (wx: number, wz: number) => ({
      px: cx + ((wx - panOffset.x) / rangeBlocks) * radiusPx,
      pz: cy + ((wz - panOffset.z) / rangeBlocks) * radiusPx,
    });

    // Optional chunk grid lines when zoomed in cleanly
    if (rangeBlocks <= 1200) {
      const step = rangeBlocks <= 400 ? 16 : 64;
      ctx.strokeStyle = 'rgba(43, 60, 54, 0.45)';
      ctx.lineWidth = 0.75;
      const minX = Math.floor((panOffset.x - rangeBlocks * 1.2) / step) * step;
      const maxX = Math.ceil((panOffset.x + rangeBlocks * 1.2) / step) * step;
      const minZ = Math.floor((panOffset.z - rangeBlocks * 1.2) / step) * step;
      const maxZ = Math.ceil((panOffset.z + rangeBlocks * 1.2) / step) * step;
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

    // Origin axes & rings around (0,0)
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

    ctx.fillStyle = '#6b7d75';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`Center: (${Math.round(panOffset.x)}, ${Math.round(panOffset.z)}) · ±${rangeBlocks}m`, 12, 18);

    // Draw waypoints
    for (const wp of dimWaypoints) {
      const { px, pz } = worldToPx(wp.x, wp.z);
      if (px < -20 || px > size + 20 || pz < -20 || pz > size + 20) continue;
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

    // Draw players (online emerald, offline slate)
    for (const pl of dimPlayers) {
      const { px, pz } = worldToPx(pl.x, pl.z);
      if (px < -20 || px > size + 20 || pz < -20 || pz > size + 20) continue;
      const isFocused = focusTarget?.name === pl.name;
      if (isFocused) {
        ctx.strokeStyle = '#14b8a6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, pz, 11, 0, Math.PI * 2);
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
  }, [mapMode, dimPlayers, dimWaypoints, rangeBlocks, panOffset, focusTarget]);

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

  const focusOnMap = (target: FocusTarget) => {
    setDimension(target.dimension);
    setFocusTarget(target);
    setPanOffset({ x: target.x, z: target.z });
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
              Zoomable WKD.gg World Explorer + Seed Map pinned where players logged in, paired with live coordinate overlay.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
                { id: 'mcseedmap', label: 'MCSeedMap (Iframe)' },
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
                onClick={() => setDimension(d)}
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
            placeholder={radar?.seed ? radar.seed : 'Auto-detect or enter seed...'}
            className="w-44 min-h-[34px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-2.5 py-1 text-xs font-mono text-[#141816] dark:text-[#eef2f0]"
          />
          <button
            type="submit"
            className="min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] px-2.5 py-1 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:border-teal-500"
          >
            {seedSavedFlash ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : 'Apply'}
          </button>
          {!effectiveSeed && !isViewer && serverOnline && (
            <button
              type="button"
              onClick={async () => {
                await onAction('cmd', 'seed');
                setTimeout(() => onRefresh(false), 700);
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
            href={wkdUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] px-2.5 py-1 text-xs font-semibold text-[#525c57] dark:text-[#94a39c] hover:text-teal-700"
          >
            <span>WKD</span>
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
                <span>Drag canvas to pan · Scroll wheel or slider to zoom</span>
                <div className="flex items-center gap-2 font-mono">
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
                    min={100}
                    max={6000}
                    step={50}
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
                  width={500}
                  height={500}
                  onMouseDown={(e) => {
                    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
                  }}
                  onMouseMove={(e) => {
                    if (!dragRef.current.active) return;
                    const dx = e.clientX - dragRef.current.lastX;
                    const dy = e.clientY - dragRef.current.lastY;
                    dragRef.current.lastX = e.clientX;
                    dragRef.current.lastY = e.clientY;
                    const scale = rangeBlocks / 215;
                    setPanOffset((prev) => ({
                      x: prev.x - dx * scale,
                      z: prev.z - dy * scale,
                    }));
                  }}
                  onMouseUp={() => {
                    dragRef.current.active = false;
                  }}
                  onMouseLeave={() => {
                    dragRef.current.active = false;
                  }}
                  onWheel={(e) => {
                    e.preventDefault();
                    setRangeBlocks((r) => Math.max(100, Math.min(8000, r + (e.deltaY > 0 ? 100 : -100))));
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
                    {focusTarget ? (
                      <>
                        Pinned on <strong className="text-[#141816] dark:text-white">{focusTarget.name}</strong> at{' '}
                        <code className="font-mono">({focusX}, {focusZ})</code>
                      </>
                    ) : (
                      'Pick a player on the right to drop a pin at their login location'
                    )}
                  </span>
                </div>
                {mapMode === 'wkd' && (
                  <div className="flex items-center gap-2 font-mono">
                    <span>Zoom {iframeZoom}x</span>
                    <input
                      type="range"
                      min={0.25}
                      max={6}
                      step={0.25}
                      value={iframeZoom}
                      onChange={(e) => setIframeZoom(Number(e.target.value))}
                      aria-label="WKD map initial zoom"
                      className="w-24 accent-teal-600"
                    />
                  </div>
                )}
              </div>

              {!effectiveSeed && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                  World seed not found yet in NBT. Click <strong>Get /seed</strong> (while online) or paste your numeric seed above to sync biomes &amp; structures with your server.
                </div>
              )}

              <div className="rounded-2xl border border-[#232c28] overflow-hidden bg-[#0f1413]">
                <iframe
                  key={mapMode === 'wkd' ? wkdUrl : mcSeedMapUrl}
                  src={mapMode === 'wkd' ? wkdUrl : mcSeedMapUrl}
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
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
              Player Login Locations ({allPlayers.length})
            </h3>
            {allPlayers.length === 0 ? (
              <p className="text-xs text-[#7a847e]">
                No saved player positions found yet. Click Sync Coords while players are online.
              </p>
            ) : (
              <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                {allPlayers.map((pl: RadarPlayer) => {
                  const isFocused = focusTarget?.name === pl.name;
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

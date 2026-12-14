import React, { useEffect, useMemo, useState } from 'react';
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
  buildWkdExplorerUrl,
  formatDimension,
  normalizeMapDimension,
  type MapDimension,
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

const DIMENSIONS: readonly MapDimension[] = ['overworld', 'the_nether', 'the_end'];
const ZOOM_PRESETS = [0.25, 0.5, 1, 2, 4] as const;
const SEED_STORAGE_KEY = 'mc263_world_seed_override_v1';

interface FocusTarget {
  kind: 'player' | 'waypoint';
  key: string;
  name: string;
  dimension: MapDimension;
  x: number;
  y?: number;
  z: number;
}

const EXTERNAL_BTN_CLASS =
  'min-h-[34px] inline-flex items-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] px-3 py-1 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eef2ed] dark:hover:bg-[#232f2b] hover:border-teal-600/50 dark:hover:border-teal-400/50 hover:text-teal-800 dark:hover:text-teal-300 active:scale-95 transition-all duration-150 mc-spring-transition whitespace-nowrap';

export const WorldRadarSection: React.FC<WorldRadarSectionProps> = ({
  radar,
  loading,
  serverOnline,
  isViewer,
  onRefresh,
  onSaveWaypoint,
  onAction,
}) => {
  const [dimension, setDimension] = useState<MapDimension>('overworld');
  const [panOffset, setPanOffset] = useState<{ x: number; z: number }>({ x: 0, z: 0 });
  const [iframeZoom, setIframeZoom] = useState<number>(0.5);
  const [wkd3dMode, setWkd3dMode] = useState<boolean>(false);
  const [followPinned, setFollowPinned] = useState<boolean>(true);
  const [autoSyncLive, setAutoSyncLive] = useState<boolean>(true);
  const [expandedMap, setExpandedMap] = useState<boolean>(false);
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
  const [seedSavedFlash, setSeedSavedFlash] = useState<boolean>(false);
  const [focusTarget, setFocusTarget] = useState<FocusTarget | null>(null);

  const [wpName, setWpName] = useState('');
  const [wpX, setWpX] = useState('0');
  const [wpY, setWpY] = useState('64');
  const [wpZ, setWpZ] = useState('0');
  const [savingWp, setSavingWp] = useState(false);

  const detectedSeed = (radar?.seed || '').trim();
  const effectiveSeed = (seedOverride.trim() || detectedSeed).trim();

  useEffect(() => {
    if (!seedOverride.trim() && detectedSeed) {
      setSeedInput(detectedSeed);
    }
  }, [detectedSeed, seedOverride]);

  const allPlayers = useMemo(
    () =>
      (radar?.players ?? [])
        .filter((p) => p.name.toLowerCase() !== 'playitprobe')
        .map((p) => ({
          ...p,
          normDim: normalizeMapDimension(p.dimension),
        })),
    [radar?.players],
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
        setDimension(first.normDim);
        setFocusTarget({
          kind: 'player',
          key: first.uuid || first.name,
          name: first.name,
          dimension: first.normDim,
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
          latest.normDim !== focusTarget.dimension)
      ) {
        setFocusTarget({
          kind: 'player',
          key: latest.uuid || latest.name,
          name: latest.name,
          dimension: latest.normDim,
          x: latest.x,
          y: latest.y,
          z: latest.z,
        });
        if (followPinned) {
          setDimension(latest.normDim);
          setPanOffset({ x: latest.x, z: latest.z });
        }
      }
    } else {
      const latestWp = allWaypoints.find(
        (w) => `${w.normDim}:${w.name}` === focusTarget.key || w.name === focusTarget.name,
      );
      if (
        latestWp &&
        (latestWp.x !== focusTarget.x ||
          latestWp.y !== focusTarget.y ||
          latestWp.z !== focusTarget.z ||
          latestWp.normDim !== focusTarget.dimension)
      ) {
        setFocusTarget({
          kind: 'waypoint',
          key: `${latestWp.normDim}:${latestWp.name}`,
          name: latestWp.name,
          dimension: latestWp.normDim,
          x: latestWp.x,
          y: latestWp.y,
          z: latestWp.z,
        });
        if (followPinned) {
          setDimension(latestWp.normDim);
          setPanOffset({ x: latestWp.x, z: latestWp.z });
        }
      }
    }
  }, [allPlayers, allWaypoints, focusTarget, followPinned]);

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
  const chunkbaseUrl = useMemo(() => buildChunkbaseUrl(mapUrlOpts), [mapUrlOpts]);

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

  const handleSwitchDimension = (nextDim: MapDimension) => {
    setDimension(nextDim);
    const dimPl =
      allPlayers.find((p) => p.normDim === nextDim && p.online) ??
      allPlayers.find((p) => p.normDim === nextDim);
    if (dimPl) {
      setFocusTarget({
        kind: 'player',
        key: dimPl.uuid || dimPl.name,
        name: dimPl.name,
        dimension: dimPl.normDim,
        x: dimPl.x,
        y: dimPl.y,
        z: dimPl.z,
      });
      setPanOffset({ x: dimPl.x, z: dimPl.z });
      return;
    }
    const dimWp = allWaypoints.find((w) => w.normDim === nextDim);
    if (dimWp) {
      setFocusTarget({
        kind: 'waypoint',
        key: `${dimWp.normDim}:${dimWp.name}`,
        name: dimWp.name,
        dimension: dimWp.normDim,
        x: dimWp.x,
        y: dimWp.y,
        z: dimWp.z,
      });
      setPanOffset({ x: dimWp.x, z: dimWp.z });
      return;
    }
    setPanOffset({ x: 0, z: 0 });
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
          <Globe className="h-4.5 w-4.5 text-teal-700 dark:text-teal-400 shrink-0" />
          <div>
            <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
              WKD.gg World Explorer &amp; Player Positions
            </h2>
            <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
              Select any player or waypoint to pin their coordinates directly inside WKD.gg World Explorer.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoSyncLive((v) => !v)}
            aria-pressed={autoSyncLive}
            title="Automatically sync player coordinates every 20 seconds"
            className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold active:scale-95 transition-all duration-150 mc-spring-transition ${
              autoSyncLive
                ? 'border-emerald-500/50 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25'
                : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-[#eef2f0] hover:bg-[#e9ede8] dark:hover:bg-[#232d29]'
            }`}
          >
            <Radio className={`h-3.5 w-3.5 ${autoSyncLive ? 'animate-pulse' : ''}`} />
            <span>Auto 20s: {autoSyncLive ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => setExpandedMap((v) => !v)}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-3 py-1.5 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#e9ede8] dark:hover:bg-[#232d29] active:scale-95 transition-all duration-150 mc-spring-transition"
          >
            {expandedMap ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span>{expandedMap ? 'Split View' : 'Wide Map'}</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => onRefresh(serverOnline && !isViewer)}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 px-3.5 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25 active:scale-95 transition-all duration-150 mc-spring-transition disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{serverOnline && !isViewer ? 'Sync Coords' : 'Refresh Map'}</span>
          </button>
        </div>
      </div>

      {/* Controls Bar: Dimension, Seed Input, Chunkbase & WKD External Shortcuts */}
      <div className="px-4 sm:px-5 py-3 border-b border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-[#eceee9] dark:bg-[#0b0e0d] p-1 border border-[#d6dad2] dark:border-[#232c28]">
          {DIMENSIONS.map((d) => {
            const count = allPlayers.filter((p) => p.normDim === d).length;
            return (
              <button
                key={d}
                type="button"
                onClick={() => handleSwitchDimension(d)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold active:scale-95 transition-all duration-150 mc-spring-transition whitespace-nowrap ${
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
            className="w-40 sm:w-44 min-h-[34px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-2.5 py-1 text-xs font-mono text-[#141816] dark:text-[#eef2f0] focus:outline-none focus:ring-2 focus:ring-teal-500/35"
          />
          <button
            type="submit"
            className="min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] px-2.5 py-1 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eef2ed] dark:hover:bg-[#232f2b] hover:border-teal-600/50 dark:hover:border-teal-400/50 hover:text-teal-800 dark:hover:text-teal-300 active:scale-95 transition-all duration-150"
          >
            {seedSavedFlash ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : 'Apply'}
          </button>
          {seedOverride && (
            <button
              type="button"
              onClick={handleClearSeedOverride}
              title="Reset back to server auto-detected seed"
              className="min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] px-2 py-1 text-xs font-semibold text-[#525c57] dark:text-[#94a39c] hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-400/50 hover:bg-rose-50 dark:hover:bg-rose-500/15 active:scale-95 transition-all duration-150"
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
              className="min-h-[34px] rounded-xl bg-teal-700 dark:bg-teal-500 text-white dark:text-[#0b0e0d] px-2.5 py-1 text-xs font-bold hover:bg-teal-800 dark:hover:bg-teal-400 active:scale-95 transition-all duration-150"
            >
              Get /seed
            </button>
          )}
          <a
            href={chunkbaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={EXTERNAL_BTN_CLASS}
            title="Chunkbase blocks iframe embedding, so open directly in a new tab"
          >
            <span>Chunkbase</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
          <a
            href={wkdUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={EXTERNAL_BTN_CLASS}
            title="Open WKD.gg World Explorer directly in a new tab"
          >
            <span>Open WKD</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
        </form>
      </div>

      {/* Main Split Layout: WKD.gg Iframe + Player Positions & Waypoints */}
      <div className={`p-4 sm:p-5 grid grid-cols-1 ${expandedMap ? '' : 'xl:grid-cols-12'} gap-5 items-start`}>
        {/* WKD.gg Explorer Viewport */}
        <div className={`${expandedMap ? '' : 'xl:col-span-8'} space-y-2.5`}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#525c57] dark:text-[#94a39c]">
            <div className="flex items-center gap-2 min-w-0">
              <Compass className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
              <span className="truncate">
                {pinInActiveDim ? (
                  <>
                    Pinned on <strong className="text-[#141816] dark:text-white">{pinInActiveDim.name}</strong> at{' '}
                    <code className="font-mono">({focusX}, {focusZ})</code>
                  </>
                ) : (
                  `Viewing ${formatDimension(dimension)} at (${focusX}, ${focusZ}) — tap Pin on any player`
                )}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 font-mono">
              <button
                type="button"
                onClick={() => setFollowPinned((v) => !v)}
                aria-pressed={followPinned}
                title="Automatically follow the pinned player when coordinates update"
                className={`rounded-lg border px-2 py-1 text-[11px] font-sans font-bold active:scale-95 transition-all duration-150 ${
                  followPinned
                    ? 'border-teal-500/50 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300'
                    : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c]'
                }`}
              >
                Follow Pin: {followPinned ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={() => setWkd3dMode((v) => !v)}
                aria-pressed={wkd3dMode}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-sans font-bold active:scale-95 transition-all duration-150 mc-spring-transition ${
                  wkd3dMode
                    ? 'border-purple-500 bg-purple-600 text-white hover:bg-purple-700'
                    : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#141816] dark:text-[#eef2f0] hover:bg-[#e9ede8] dark:hover:bg-[#232d29]'
                }`}
              >
                {wkd3dMode ? <Box className="h-3 w-3" /> : <Layers className="h-3 w-3" />}
                <span>{wkd3dMode ? '3D Terrain' : '2D Biomes'}</span>
              </button>

              <div className="inline-flex rounded-lg bg-[#eceee9] dark:bg-[#0b0e0d] p-0.5 border border-[#d6dad2] dark:border-[#232c28]">
                {ZOOM_PRESETS.map((zVal) => (
                  <button
                    key={zVal}
                    type="button"
                    onClick={() => setIframeZoom(zVal)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold active:scale-95 transition-all duration-150 ${
                      iframeZoom === zVal
                        ? 'bg-white dark:bg-[#1b2320] text-teal-700 dark:text-teal-300 shadow-xs'
                        : 'text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white'
                    }`}
                  >
                    {zVal}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          {!effectiveSeed && (
            <div className="mc-anim-pop rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
              World seed not detected yet — previewing pinned coordinates on seed <code className="font-mono font-bold">0</code>. Click <strong>Sync Coords</strong> or <strong>Get /seed</strong> (while online) or paste your numeric seed above.
            </div>
          )}

          <div
            data-swipe-ignore="true"
            className="mc-anim-fade-up rounded-2xl border border-[#232c28] overflow-hidden bg-[#0f1413] shadow-xs"
          >
            <iframe
              key={wkdUrl}
              src={wkdUrl}
              title="WKD.gg Minecraft World Explorer"
              className={`w-full border-0 ${expandedMap ? 'h-[640px]' : 'h-[480px] sm:h-[560px]'}`}
              allow="fullscreen"
              loading="lazy"
            />
          </div>
        </div>

        {/* Side Column: Player Login Positions & Saved Waypoints */}
        <div className={`${expandedMap ? '' : 'xl:col-span-4'} space-y-4`}>
          <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
                Player Login Locations ({allPlayers.length})
              </h3>
              {effectiveSeed && (
                <span className="text-[10px] font-mono text-teal-700 dark:text-teal-400">
                  Seed: {effectiveSeed}
                </span>
              )}
            </div>
            {allPlayers.length === 0 ? (
              <p className="text-xs text-[#7a847e]">
                No saved player positions found yet. Click Sync Coords while players are online.
              </p>
            ) : (
              <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                {allPlayers.map((pl: RadarPlayer & { normDim: MapDimension }) => {
                  const isFocused = focusTarget?.kind === 'player' && focusTarget.name === pl.name;
                  return (
                    <div
                      key={pl.uuid}
                      className={`rounded-lg border px-3 py-2 text-xs transition-all duration-150 ${
                        isFocused
                          ? 'border-teal-500 bg-teal-50/75 dark:bg-teal-500/15 shadow-xs'
                          : 'border-[#e2e5df] dark:border-[#232c28] bg-white dark:bg-[#151b19] hover:border-teal-500/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            focusOnMap({
                              kind: 'player',
                              key: pl.uuid || pl.name,
                              name: pl.name,
                              dimension: pl.normDim,
                              x: pl.x,
                              y: pl.y,
                              z: pl.z,
                            })
                          }
                          className="flex items-center gap-2 min-w-0 text-left group"
                        >
                          <span
                            className={`h-2 w-2 rounded-full shrink-0 ${
                              pl.online ? 'bg-emerald-500' : 'bg-[#94a39c]'
                            }`}
                          />
                          <span className="font-bold font-mono text-[#141816] dark:text-[#eef2f0] group-hover:text-teal-700 dark:group-hover:text-teal-300 truncate transition-colors">
                            {pl.name}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c] shrink-0">
                            {formatDimension(pl.normDim)}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            focusOnMap({
                              kind: 'player',
                              key: pl.uuid || pl.name,
                              name: pl.name,
                              dimension: pl.normDim,
                              x: pl.x,
                              y: pl.y,
                              z: pl.z,
                            })
                          }
                          className={`shrink-0 inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold active:scale-95 transition-all duration-150 ${
                            isFocused
                              ? 'bg-amber-500 text-[#0b0e0d] hover:bg-amber-400'
                              : 'bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 dark:text-[#0b0e0d] text-white'
                          }`}
                        >
                          <Crosshair className="h-3 w-3" />
                          <span>{isFocused ? 'Pinned' : 'Pin'}</span>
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
                                setDimension(pl.normDim);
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
                {dimWaypoints.map((wp: Waypoint & { normDim: MapDimension }) => {
                  const isFocused = focusTarget?.kind === 'waypoint' && focusTarget.name === wp.name;
                  return (
                    <div
                      key={`${wp.normDim}-${wp.name}`}
                      className={`flex flex-wrap items-center justify-between gap-2 text-xs rounded-lg border px-3 py-2 transition-all duration-150 ${
                        isFocused
                          ? 'border-amber-500 bg-amber-50/60 dark:bg-amber-500/10'
                          : 'bg-white dark:bg-[#151b19] border-[#e2e5df] dark:border-[#232c28]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          focusOnMap({
                            kind: 'waypoint',
                            key: `${wp.normDim}:${wp.name}`,
                            name: wp.name,
                            dimension: wp.normDim,
                            x: wp.x,
                            y: wp.y,
                            z: wp.z,
                          })
                        }
                        className="flex items-center gap-2 min-w-0 text-left hover:text-teal-700 dark:hover:text-teal-300 transition-colors"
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
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25 active:scale-95 transition-all disabled:opacity-40"
                          >
                            <Navigation className="h-3 w-3" />
                            <span>TP @a</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSaveWaypoint({ action: 'delete', name: wp.name })}
                            aria-label={`Delete waypoint ${wp.name}`}
                            className="p-1.5 rounded-md text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 active:scale-95 transition-all"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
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
                    className="sm:col-span-4 rounded-xl bg-white dark:bg-[#151b19] border border-[#d6dad2] dark:border-[#2a3530] px-3 py-2 text-xs text-[#141816] dark:text-[#eef2f0] focus:outline-none focus:ring-2 focus:ring-teal-500/35"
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
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-3 py-2 text-xs font-bold text-white active:scale-95 transition-all disabled:opacity-45"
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

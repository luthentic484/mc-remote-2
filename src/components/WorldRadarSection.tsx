import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, MapPin, Navigation, Plus, RefreshCw, Trash2 } from 'lucide-react';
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

export const WorldRadarSection: React.FC<WorldRadarSectionProps> = ({
  radar,
  loading,
  serverOnline,
  isViewer,
  onRefresh,
  onSaveWaypoint,
  onAction,
}) => {
  const [dimension, setDimension] = useState<string>('overworld');
  const [rangeBlocks, setRangeBlocks] = useState<number>(600);
  const [wpName, setWpName] = useState('');
  const [wpX, setWpX] = useState('0');
  const [wpY, setWpY] = useState('64');
  const [wpZ, setWpZ] = useState('0');
  const [savingWp, setSavingWp] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const dimPlayers = useMemo(
    () => (radar?.players ?? []).filter((p) => p.dimension === dimension),
    [radar?.players, dimension],
  );
  const dimWaypoints = useMemo(
    () => (radar?.waypoints ?? []).filter((w) => w.dimension === dimension),
    [radar?.waypoints, dimension],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 460;
    const cx = size / 2;
    const cy = size / 2;
    const radiusPx = 195;

    ctx.fillStyle = '#0f1413';
    ctx.fillRect(0, 0, size, size);

    // Coordinate rings
    ctx.strokeStyle = '#1f2b27';
    ctx.lineWidth = 1;
    for (const frac of [0.25, 0.5, 0.75, 1]) {
      ctx.beginPath();
      ctx.arc(cx, cy, radiusPx * frac, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#2b3c36';
    ctx.beginPath();
    ctx.moveTo(20, cy);
    ctx.lineTo(size - 20, cy);
    ctx.moveTo(cx, 20);
    ctx.lineTo(cx, size - 20);
    ctx.stroke();

    ctx.fillStyle = '#6b7d75';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('N (-Z)', cx - 22, 16);
    ctx.fillText('S (+Z)', cx - 22, size - 8);
    ctx.fillText('W (-X)', 8, cy - 6);
    ctx.fillText('E (+X)', size - 48, cy - 6);

    const toPx = (x: number, z: number) => ({
      px: Math.max(18, Math.min(size - 18, cx + (x / rangeBlocks) * radiusPx)),
      pz: Math.max(22, Math.min(size - 18, cy + (z / rangeBlocks) * radiusPx)),
    });

    // Draw waypoints
    for (const wp of dimWaypoints) {
      const { px, pz } = toPx(wp.x, wp.z);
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
      const { px, pz } = toPx(pl.x, pl.z);
      ctx.fillStyle = pl.online ? '#10b981' : '#94a3b8';
      ctx.beginPath();
      ctx.arc(px, pz, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = pl.online ? '#eef2f0' : '#94a39c';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`${pl.name} (${Math.round(pl.x)},${Math.round(pl.z)})`, px + 9, pz - 4);
    }
  }, [dimPlayers, dimWaypoints, rangeBlocks]);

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
      <div className="px-4 sm:px-5 py-3.5 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Compass className="h-4.5 w-4.5 text-teal-700 dark:text-teal-400" />
          <div>
            <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
              Zero-RAM World Radar &amp; Waypoints
            </h2>
            <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
              Live and offline player positions plotted from NBT coordinates with saved server waypoints.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => onRefresh(serverOnline && !isViewer)}
          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-teal-200 dark:border-teal-500/30 bg-teal-50 dark:bg-teal-500/15 px-3.5 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{serverOnline && !isViewer ? 'Sync Coords' : 'Refresh Radar'}</span>
        </button>
      </div>

      <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl bg-[#f4f5f2] dark:bg-[#111614] p-1 border border-[#e2e5df] dark:border-[#232c28]">
              {DIMENSIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDimension(d)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    dimension === d
                      ? 'bg-white dark:bg-[#1b2320] text-teal-700 dark:text-teal-300 shadow-xs'
                      : 'text-[#525c57] dark:text-[#94a39c]'
                  }`}
                >
                  {formatDimension(d)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs font-mono text-[#525c57] dark:text-[#94a39c]">
              <span>±{rangeBlocks}m</span>
              <input
                type="range"
                min={200}
                max={5000}
                step={100}
                value={rangeBlocks}
                onChange={(e) => setRangeBlocks(Number(e.target.value))}
                aria-label="Radar zoom range"
                className="w-24 accent-teal-600"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[#232c28] overflow-hidden bg-[#0f1413] flex justify-center">
            <canvas
              ref={canvasRef}
              width={460}
              height={460}
              className="w-full max-w-[460px] aspect-square block"
            />
          </div>
        </div>

        <div className="space-y-4">
          {/* Player coordinates list */}
          <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3.5 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
              Players in {formatDimension(dimension)} ({dimPlayers.length})
            </h3>
            {dimPlayers.length === 0 ? (
              <p className="text-xs text-[#7a847e]">No recorded players in this dimension.</p>
            ) : (
              <div className="space-y-2">
                {dimPlayers.map((pl: RadarPlayer) => (
                  <div
                    key={pl.uuid}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs rounded-lg bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] px-3 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`h-2 w-2 rounded-full ${pl.online ? 'bg-emerald-500' : 'bg-[#94a39c]'}`}
                      />
                      <span className="font-bold font-mono text-[#141816] dark:text-[#eef2f0]">
                        {pl.name}
                      </span>
                      <span className="font-mono text-[#7a847e]">
                        ({pl.x}, {pl.y}, {pl.z})
                      </span>
                    </div>
                    {!isViewer && (
                      <button
                        type="button"
                        onClick={() => {
                          setWpX(String(Math.round(pl.x)));
                          setWpY(String(Math.round(pl.y)));
                          setWpZ(String(Math.round(pl.z)));
                        }}
                        className="px-2 py-1 rounded-md text-[11px] font-semibold bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c] hover:text-teal-700"
                      >
                        Copy Coords
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Waypoints */}
          <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3.5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
              Saved Waypoints ({dimWaypoints.length})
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
                    <div className="flex items-center gap-2 min-w-0">
                      <MapPin className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                      <span className="font-bold text-[#141816] dark:text-[#eef2f0]">
                        {wp.name}
                      </span>
                      <span className="font-mono text-[#7a847e]">
                        ({wp.x}, {wp.y}, {wp.z})
                      </span>
                    </div>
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

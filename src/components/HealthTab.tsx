import React from 'react';
import { Activity, Cpu, Flame, HardDrive, MemoryStick, RefreshCw } from 'lucide-react';
import type { ServerState, SparkReport } from '../types/server';
import {
  formatMetric,
  getMsptColorClass,
  getRamBarTone,
  getTpsColorClass,
} from '../utils/consoleFormat';
import {
  ProgressActionButton,
  SkeletonHandoff,
  SkeletonRows,
  VelocityTiltCard,
} from './MotionPrimitives';

interface HealthTabProps {
  state: ServerState;
  spark?: SparkReport | null;
  loadingSpark?: boolean;
  onRefreshSpark?: (live: boolean) => void;
}

interface SparklineCardProps {
  title: string;
  unit: string;
  values: number[];
  minDomain: number;
  maxDomain: number;
  stroke: string;
  fillId: string;
  latestValue: string;
  staggerIndex?: number;
}

const SparklineCard: React.FC<SparklineCardProps> = ({
  title,
  unit,
  values,
  minDomain,
  maxDomain,
  stroke,
  fillId,
  latestValue,
  staggerIndex = 0,
}) => {
  const safeValues = values.length >= 2 ? values : [minDomain, values[0] ?? minDomain];
  const width = 320;
  const height = 96;
  const padX = 4;
  const padY = 8;

  const span = Math.max(0.1, maxDomain - minDomain);
  const points = safeValues.map((v, idx) => {
    const x = padX + (idx / (safeValues.length - 1)) * (width - padX * 2);
    const clamped = Math.min(maxDomain, Math.max(minDomain, v));
    const ratio = (clamped - minDomain) / span;
    const y = height - padY - ratio * (height - padY * 2);
    return { x, y };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L${points[points.length - 1].x.toFixed(1)},${height} L${points[0].x.toFixed(1)},${height} Z`;

  const hasSamples = values.length > 0;
  const minSeen = hasSamples ? Math.min(...safeValues).toFixed(1) : '—';
  const maxSeen = hasSamples ? Math.max(...safeValues).toFixed(1) : '—';

  return (
    <VelocityTiltCard
      maxDeg={2.8}
      style={{ '--stagger-i': staggerIndex } as React.CSSProperties}
      className="mc-stagger mc-card-hover rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-4 sm:p-5 hover:border-[#cfd5ca] dark:hover:border-[#313e38]"
    >
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <h3 className="text-sm font-bold text-[#141816] dark:text-[#eef2f0]">{title}</h3>
        <span className="text-base font-mono font-bold tabular-nums text-[#141816] dark:text-white whitespace-nowrap">
          {latestValue}
          {latestValue !== '—' && (
            <span className="text-xs font-semibold text-[#525c57] dark:text-[#94a39c] ml-1">
              {unit}
            </span>
          )}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${title} sparkline`}
        className="w-full h-24 overflow-visible"
      >
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <line
          x1={0}
          y1={height / 2}
          x2={width}
          y2={height / 2}
          stroke="currentColor"
          className="text-[#e2e5df] dark:text-[#232c28]"
          strokeDasharray="4 4"
          strokeWidth="1"
        />
        <path d={areaPath} fill={`url(#${fillId})`} className="mc-anim-fade" />
        <path
          d={linePath}
          pathLength={1}
          fill="none"
          stroke={stroke}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="mc-sparkline-path"
        />
        <circle
          cx={points[points.length - 1].x}
          cy={points[points.length - 1].y}
          r="3.8"
          fill={stroke}
          className="mc-anim-pop"
        />
      </svg>

      <div className="mt-2.5 flex items-center justify-between text-xs font-mono tabular-nums text-[#525c57] dark:text-[#94a39c]">
        <span>
          Min: {minSeen}{hasSamples ? ` ${unit}` : ''}
        </span>
        <span>
          Max: {maxSeen}{hasSamples ? ` ${unit}` : ''}
        </span>
      </div>
    </VelocityTiltCard>
  );
};

export const HealthTab: React.FC<HealthTabProps> = ({
  state,
  spark,
  loadingSpark = false,
  onRefreshSpark,
}) => {
  const isViewer = state.role === 'viewer';
  const ramTone = getRamBarTone(state.vm_pct);

  return (
    <div className="space-y-4">
      {/* Detailed KPIs */}
      <section aria-label="Detailed telemetry KPIs" className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-4">
        {/* TPS / MSPT */}
        <VelocityTiltCard
          maxDeg={2.6}
          style={{ '--stagger-i': 0 } as React.CSSProperties}
          className="mc-stagger mc-card-hover rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-3.5 sm:p-5 flex flex-col justify-between hover:border-[#cfd5ca] dark:hover:border-[#313e38]"
        >
          <div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] sm:text-xs font-semibold text-[#525c57] dark:text-[#94a39c] truncate">
                Tick Rate
              </span>
              <Activity className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
            </div>
            <div className="mt-1.5 sm:mt-2 flex items-baseline gap-1.5 sm:gap-2.5">
              <span
                className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums ${getTpsColorClass(
                  state.tps,
                )}`}
              >
                {formatMetric(state.tps, 1)}
              </span>
              <span className="text-[11px] sm:text-xs font-semibold text-[#525c57] dark:text-[#94a39c]">TPS</span>
            </div>
          </div>
          <div className="mt-2.5 sm:mt-4 pt-2 sm:pt-3 border-t border-[#e2e5df] dark:border-[#232c28] flex items-center justify-between text-[11px] sm:text-xs font-mono tabular-nums">
            <span className="text-[#525c57] dark:text-[#94a39c]">MSPT</span>
            <span className={`font-semibold truncate ${getMsptColorClass(state.mspt)}`}>
              {state.mspt !== null && state.mspt !== undefined
                ? `${formatMetric(state.mspt, 1)} ms`
                : '—'}
            </span>
          </div>
        </VelocityTiltCard>

        {/* CPU & Load Avg */}
        <VelocityTiltCard
          maxDeg={2.6}
          style={{ '--stagger-i': 1 } as React.CSSProperties}
          className="mc-stagger mc-card-hover rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-3.5 sm:p-5 flex flex-col justify-between hover:border-[#cfd5ca] dark:hover:border-[#313e38]"
        >
          <div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] sm:text-xs font-semibold text-[#525c57] dark:text-[#94a39c] truncate">
                CPU &amp; Load
              </span>
              <Cpu className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-sky-700 dark:text-sky-400" />
            </div>
            <div className="mt-1.5 sm:mt-2 flex items-baseline gap-1.5 sm:gap-2.5">
              <span className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#141816] dark:text-white">
                {formatMetric(state.cpu, 1, '%')}
              </span>
              <span className="text-[10.5px] sm:text-xs font-mono font-semibold text-[#525c57] dark:text-[#94a39c]">
                {state.cpus}v
              </span>
            </div>
          </div>
          <div className="mt-2.5 sm:mt-4 pt-2 sm:pt-3 border-t border-[#e2e5df] dark:border-[#232c28] flex items-center justify-between text-[11px] sm:text-xs font-mono tabular-nums">
            <span className="text-[#525c57] dark:text-[#94a39c]">Load</span>
            <span className="font-semibold text-[#141816] dark:text-[#eef2f0] truncate">
              {state.load1.toFixed(2)} / {state.load5.toFixed(2)}
            </span>
          </div>
        </VelocityTiltCard>

        {/* Colab VM RAM & Java Heap */}
        <VelocityTiltCard
          maxDeg={2.6}
          style={{ '--stagger-i': 2 } as React.CSSProperties}
          className="col-span-2 md:col-span-1 mc-stagger mc-card-hover rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-3.5 sm:p-5 flex flex-col justify-between hover:border-[#cfd5ca] dark:hover:border-[#313e38]"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-semibold text-[#525c57] dark:text-[#94a39c]">
                Colab VM Memory (12.7 GB)
              </span>
              <MemoryStick className="h-4 w-4 text-teal-700 dark:text-teal-400" />
            </div>
            <div className="mt-1.5 sm:mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span className="text-xl xl:text-2xl font-bold font-mono tabular-nums text-[#141816] dark:text-white whitespace-nowrap">
                {state.vm_used.toFixed(1)} / {state.vm_total.toFixed(1)} GB
              </span>
              <span className={`text-xs font-mono font-semibold whitespace-nowrap ${ramTone.textClass}`}>
                {state.vm_pct.toFixed(1)}% · {ramTone.label}
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full rounded-full bg-[#eceee9] dark:bg-[#0b0e0d] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 mc-anim-bar ${ramTone.barClass}`}
                style={{ width: `${Math.min(100, Math.max(2, state.vm_pct))}%` }}
              />
            </div>
          </div>
          <div className="mt-2.5 sm:mt-3 pt-2 sm:pt-3 border-t border-[#e2e5df] dark:border-[#232c28] flex items-center justify-between text-[11px] sm:text-xs font-mono tabular-nums text-[#141816] dark:text-[#eef2f0]">
            <span className="whitespace-nowrap font-semibold">RSS: {state.java_rss}</span>
            <span className="text-[#525c57] dark:text-[#94a39c] whitespace-nowrap">{state.heap}</span>
          </div>
        </VelocityTiltCard>
      </section>

      {/* 3 Sparkline Charts */}
      <section aria-label="Telemetry history charts" className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <SparklineCard
          title="TPS History"
          unit="TPS"
          values={state.hist?.tps ?? []}
          minDomain={10}
          maxDomain={20.5}
          stroke="#059669"
          fillId="spark-tps"
          latestValue={formatMetric(state.tps, 1)}
          staggerIndex={3}
        />
        <SparklineCard
          title="CPU % History"
          unit="%"
          values={state.hist?.cpu ?? []}
          minDomain={0}
          maxDomain={100}
          stroke="#0284c7"
          fillId="spark-cpu"
          latestValue={formatMetric(state.cpu, 1)}
          staggerIndex={4}
        />
        <SparklineCard
          title="VM RAM % History"
          unit="%"
          values={state.hist?.ram ?? []}
          minDomain={0}
          maxDomain={100}
          stroke="#0f766e"
          fillId="spark-ram"
          latestValue={formatMetric(state.vm_pct, 1)}
          staggerIndex={5}
        />
      </section>

      {/* Storage Breakdown */}
      <section
        aria-label="Storage breakdown"
        className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-5"
      >
        <div className="flex items-center gap-2.5 mb-4">
          <HardDrive className="h-4.5 w-4.5 text-teal-700 dark:text-teal-400" />
          <h3 className="text-sm font-bold text-[#141816] dark:text-[#eef2f0]">
            Storage &amp; Disk Footprint
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#e2e5df] dark:divide-[#232c28] rounded-xl bg-[#f9faf8] dark:bg-[#111614] border border-[#e2e5df] dark:border-[#232c28]">
          <div className="p-4">
            <div className="text-xs font-semibold text-[#525c57] dark:text-[#94a39c]">
              Active World Size
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[#141816] dark:text-white">
              {state.world_mb.toFixed(1)} MB
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs font-semibold text-[#525c57] dark:text-[#94a39c]">
              Drive Snapshots
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[#141816] dark:text-white">
              {state.snap_cnt} files · {state.snap_mb.toFixed(1)} MB
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs font-semibold text-[#525c57] dark:text-[#94a39c]">
              Colab Local SSD Free
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              {state.ssd_free.toFixed(1)} GB
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs font-semibold text-[#525c57] dark:text-[#94a39c]">
              Session Uptime
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[#141816] dark:text-white">
              {state.uptime}
            </div>
          </div>
        </div>
      </section>

      {/* Spark Lag Detective */}
      <section
        aria-label="Spark Lag Detective"
        className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] overflow-hidden"
      >
        <div className="p-4 sm:p-5 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300">
              <Flame className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
                Spark Lag Detective
              </h2>
              <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
                Detailed TPS, tick duration percentiles, CPU load, and memory breakdown
              </p>
            </div>
          </div>

          {onRefreshSpark && (
            <div className="flex flex-wrap items-center gap-2">
              <ProgressActionButton
                type="button"
                busy={loadingSpark}
                idleIcon={<RefreshCw className="h-3.5 w-3.5" />}
                idleLabel="Refresh Cached"
                busyLabel="Refreshing…"
                doneLabel="Updated"
                onClick={() => onRefreshSpark(false)}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-3 py-1.5 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29] transition-colors disabled:opacity-50"
              />
              {!isViewer && (
                <ProgressActionButton
                  type="button"
                  magnetic
                  busy={loadingSpark}
                  disabled={state.status !== 'ONLINE'}
                  idleIcon={<Flame className="h-3.5 w-3.5" />}
                  idleLabel="Run Live Spark Scan"
                  busyLabel="Scanning…"
                  doneLabel="Scan Ready"
                  onClick={() => onRefreshSpark(true)}
                  className="mc-btn-sheen min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-white dark:text-[#0b0e0d] disabled:opacity-50"
                />
              )}
            </div>
          )}
        </div>

        <SkeletonHandoff
          loading={loadingSpark}
          skeleton={<SkeletonRows count={3} heightClass="h-16" />}
          className="p-4 sm:p-5 space-y-4"
        >
          {spark ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {[
                  ['TPS 5s', spark.tps_5s],
                  ['TPS 10s', spark.tps_10s],
                  ['TPS 1m', spark.tps_1m],
                  ['TPS 5m', spark.tps_5m],
                  ['TPS 15m', spark.tps_15m],
                ].map(([label, val]) => (
                  <div
                    key={label as string}
                    className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] p-3"
                  >
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
                      {label}
                    </div>
                    <div
                      className={`mt-1 text-lg font-extrabold font-mono tabular-nums ${getTpsColorClass(
                        typeof val === 'number' ? val : null,
                      )}`}
                    >
                      {formatMetric(typeof val === 'number' ? val : null, 1)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  ['MSPT Min', spark.mspt_min],
                  ['MSPT Med', spark.mspt_med],
                  ['MSPT 95%', spark.mspt_p95],
                  ['MSPT Max', spark.mspt_max],
                ].map(([label, val]) => (
                  <div
                    key={label as string}
                    className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] p-3"
                  >
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
                      {label}
                    </div>
                    <div
                      className={`mt-1 text-base font-bold font-mono tabular-nums ${getMsptColorClass(
                        typeof val === 'number' ? val : null,
                      )}`}
                    >
                      {typeof val === 'number' ? `${val.toFixed(1)} ms` : '--'}
                    </div>
                  </div>
                ))}
              </div>

              {(spark.cpu_process !== null || spark.cpu_system !== null || spark.memory_summary) && (
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[#525c57] dark:text-[#94a39c]">
                  {spark.cpu_process !== null && (
                    <span className="rounded-lg border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] px-2.5 py-1">
                      Process CPU: <strong className="text-[#141816] dark:text-white">{spark.cpu_process}%</strong>
                    </span>
                  )}
                  {spark.cpu_system !== null && (
                    <span className="rounded-lg border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] px-2.5 py-1">
                      System CPU: <strong className="text-[#141816] dark:text-white">{spark.cpu_system}%</strong>
                    </span>
                  )}
                  {spark.memory_summary && (
                    <span className="rounded-lg border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] px-2.5 py-1">
                      Heap: <strong className="text-[#141816] dark:text-white">{spark.memory_summary}</strong>
                    </span>
                  )}
                </div>
              )}

              {spark.lines && spark.lines.length > 0 && (
                <pre className="max-h-40 overflow-y-auto rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#141816] text-[#d6e2dc] p-3 text-[11px] font-mono leading-relaxed whitespace-pre-wrap">
                  {spark.lines.join('\n')}
                </pre>
              )}
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#111614] py-8 text-center text-sm text-[#525c57] dark:text-[#94a39c]">
              {loadingSpark
                ? 'Reading Spark telemetry...'
                : 'No Spark telemetry captured yet. Click Refresh Cached or Run Live Spark Scan.'}
            </div>
          )}
        </SkeletonHandoff>
      </section>
    </div>
  );
};

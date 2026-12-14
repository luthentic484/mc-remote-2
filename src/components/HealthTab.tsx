import React from 'react';
import { Activity, Cpu, HardDrive, MemoryStick } from 'lucide-react';
import type { ServerState } from '../types/server';
import {
  formatMetric,
  getMsptColorClass,
  getRamBarTone,
  getTpsColorClass,
} from '../utils/consoleFormat';

interface HealthTabProps {
  state: ServerState;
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
    <div className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-4 sm:p-5">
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
        <path d={areaPath} fill={`url(#${fillId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={stroke}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx={points[points.length - 1].x}
          cy={points[points.length - 1].y}
          r="3.8"
          fill={stroke}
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
    </div>
  );
};

export const HealthTab: React.FC<HealthTabProps> = ({ state }) => {
  const ramTone = getRamBarTone(state.vm_pct);

  return (
    <div className="space-y-4">
      {/* Detailed KPIs */}
      <section aria-label="Detailed telemetry KPIs" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* TPS / MSPT */}
        <div className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#525c57] dark:text-[#94a39c]">
                Tick Rate &amp; MSPT
              </span>
              <Activity className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span
                className={`text-3xl font-bold font-mono tabular-nums ${getTpsColorClass(
                  state.tps,
                )}`}
              >
                {formatMetric(state.tps, 1)}
              </span>
              <span className="text-xs font-semibold text-[#525c57] dark:text-[#94a39c]">TPS</span>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#e2e5df] dark:border-[#232c28] flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="text-[#525c57] dark:text-[#94a39c]">MSPT</span>
            <span className={`font-semibold ${getMsptColorClass(state.mspt)}`}>
              {state.mspt !== null && state.mspt !== undefined
                ? `${formatMetric(state.mspt, 1)} ms / 50 ms`
                : '—'}
            </span>
          </div>
        </div>

        {/* CPU & Load Avg */}
        <div className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#525c57] dark:text-[#94a39c]">
                CPU &amp; Load Average
              </span>
              <Cpu className="h-4 w-4 text-sky-700 dark:text-sky-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-3xl font-bold font-mono tabular-nums text-[#141816] dark:text-white">
                {formatMetric(state.cpu, 1, '%')}
              </span>
              <span className="text-xs font-mono font-semibold text-[#525c57] dark:text-[#94a39c]">
                {state.cpus} vCPU
              </span>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#e2e5df] dark:border-[#232c28] flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="text-[#525c57] dark:text-[#94a39c]">Load 1m / 5m</span>
            <span className="font-semibold text-[#141816] dark:text-[#eef2f0]">
              {state.load1.toFixed(2)} / {state.load5.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Colab VM RAM & Java Heap */}
        <div className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#525c57] dark:text-[#94a39c]">
                Colab VM Memory (12.7 GB)
              </span>
              <MemoryStick className="h-4 w-4 text-teal-700 dark:text-teal-400" />
            </div>
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span className="text-xl xl:text-2xl font-bold font-mono tabular-nums text-[#141816] dark:text-white whitespace-nowrap">
                {state.vm_used.toFixed(1)} / {state.vm_total.toFixed(1)} GB
              </span>
              <span className={`text-xs font-mono font-semibold whitespace-nowrap ${ramTone.textClass}`}>
                {state.vm_pct.toFixed(1)}% · {ramTone.label}
              </span>
            </div>
            <div className="mt-2.5 h-2.5 w-full rounded-full bg-[#eceee9] dark:bg-[#0b0e0d] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${ramTone.barClass}`}
                style={{ width: `${Math.min(100, Math.max(2, state.vm_pct))}%` }}
              />
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-[#e2e5df] dark:border-[#232c28] flex items-center justify-between text-xs font-mono tabular-nums text-[#141816] dark:text-[#eef2f0]">
            <span className="whitespace-nowrap font-semibold">RSS: {state.java_rss}</span>
            <span className="text-[#525c57] dark:text-[#94a39c] whitespace-nowrap">{state.heap}</span>
          </div>
        </div>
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
    </div>
  );
};

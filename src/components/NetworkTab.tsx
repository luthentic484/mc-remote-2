import React, { useState } from 'react';
import { Check, Copy, Globe, Link2, Network, RotateCw } from 'lucide-react';
import type { ActionName, ServerState } from '../types/server';
import { SERVER_ADDRESSES } from '../utils/serverAddresses';

interface NetworkTabProps {
  state: ServerState;
  onAction: (action: ActionName, cmd?: string) => Promise<void> | void;
  viewerUrl?: string;
}

type CopyKey = 'java' | 'javaPort' | 'bedrock' | 'bedrockPort' | 'bedrockFallback' | 'viewer';

export const NetworkTab: React.FC<NetworkTabProps> = ({ state, onAction, viewerUrl = '' }) => {
  const [copiedKey, setCopiedKey] = useState<CopyKey | null>(null);
  const isViewer = state.role === 'viewer';

  const copyText = async (val: string, key: CopyKey) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="space-y-4">
      {/* Playit.gg & Geyser Crossplay Strip */}
      <section
        aria-label="Playit and Geyser network summary"
        className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] overflow-hidden"
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700/10 dark:bg-teal-400/15 border border-teal-700/20 dark:border-teal-400/25 text-teal-700 dark:text-teal-300">
              <Network className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
                Playit.gg &amp; Geyser Crossplay
              </h2>
              <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
                Java TCP, Bedrock NetherNet signaling, and tunnel health
              </p>
            </div>
          </div>

          {!isViewer && (
            <button
              type="button"
              onClick={() => onAction('playit')}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-teal-700/30 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 px-3.5 py-2 text-xs font-bold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>Reconnect Playit</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 lg:divide-x divide-[#e2e5df] dark:divide-[#232c28]">
          <div className="p-4 border-r sm:border-r-0 border-[#e2e5df] dark:border-[#232c28]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
              Playit State
            </div>
            <div
              className={`mt-1 text-sm sm:text-base font-bold ${
                state.playit_state === 'Connected'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-300'
              }`}
            >
              {state.playit_state}
            </div>
          </div>

          <div className="p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
              Active Tunnels
            </div>
            <div className="mt-1 text-sm sm:text-base font-mono font-bold text-[#141816] dark:text-white tabular-nums">
              {state.tunnels}
            </div>
          </div>

          <div className="p-4 border-r sm:border-r-0 border-[#e2e5df] dark:border-[#232c28]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
              Java Port
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-sm sm:text-base font-mono font-bold text-blue-700 dark:text-sky-300 tabular-nums">
                {state.port}
              </span>
              <button
                type="button"
                onClick={() => copyText(String(state.port), 'javaPort')}
                aria-label="Copy Java port"
                className="p-1 rounded-md text-[#525c57] dark:text-[#94a39c] hover:text-teal-700 dark:hover:text-teal-300"
              >
                {copiedKey === 'javaPort' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          <div className="p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
              Bedrock Port
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-sm sm:text-base font-mono font-bold text-teal-700 dark:text-teal-300 tabular-nums">
                {state.bedrock_port}
              </span>
              <button
                type="button"
                onClick={() => copyText(String(state.bedrock_port), 'bedrockPort')}
                aria-label="Copy Bedrock port"
                className="p-1 rounded-md text-[#525c57] dark:text-[#94a39c] hover:text-teal-700 dark:hover:text-teal-300"
              >
                {copiedKey === 'bedrockPort' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          <div className="p-4 border-r sm:border-r-0 border-[#e2e5df] dark:border-[#232c28]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
              NetherNet Status
            </div>
            <div
              className={`mt-1 text-sm sm:text-base font-bold truncate ${
                state.bedrock_state === 'NetherNet Online'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-300'
              }`}
            >
              {state.bedrock_state}
            </div>
          </div>

          <div className="p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
              Transport
            </div>
            <div className="mt-1 text-sm font-mono font-bold text-[#141816] dark:text-[#eef2f0] flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
              <span className="truncate">{state.transport}</span>
            </div>
          </div>
        </div>
      </section>

      {/* How to Join Quick Reference (visible to both friends and admins) */}
      <section
        aria-label="How to join Java and Bedrock"
        className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
              Server Addresses &amp; How to Join
            </h2>
            <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
              Tap any Playit.gg address below to copy it straight into Minecraft.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-500/30">
            Crossplay Ready
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-blue-700 dark:text-sky-300">
                Java Edition (Fabric 26.3)
              </span>
              <span className="text-[11px] font-mono text-[#7a847e]">
                Port {state.port}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#0b0e0d] px-3 py-2">
              <code className="text-xs sm:text-sm font-mono font-bold text-[#141816] dark:text-sky-300 break-all">
                {SERVER_ADDRESSES.javaHost}
              </code>
              <button
                type="button"
                onClick={() => copyText(SERVER_ADDRESSES.javaHost, 'java')}
                className="shrink-0 inline-flex items-center gap-1 rounded-md border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#151b19] px-2 py-1 text-[11px] font-semibold text-[#141816] dark:text-[#eef2f0] hover:border-teal-500/60"
              >
                {copiedKey === 'java' ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                <span>{copiedKey === 'java' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p className="text-xs text-[#525c57] dark:text-[#94a39c] leading-relaxed">
              Add this address in Multiplayer on Fabric 26.3. No port suffix is required. Your Voxy LOD cache stays tied to this same server address.
            </p>
          </div>

          <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-teal-700 dark:text-teal-300">
                Bedrock Edition (Geyser)
              </span>
              <span className="text-[11px] font-mono text-[#7a847e]">
                Port {SERVER_ADDRESSES.bedrockPort}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#0b0e0d] px-3 py-2">
              <code className="text-xs sm:text-sm font-mono font-bold text-[#141816] dark:text-teal-300 break-all">
                {SERVER_ADDRESSES.bedrockAddress}
              </code>
              <button
                type="button"
                onClick={() => copyText(SERVER_ADDRESSES.bedrockAddress, 'bedrock')}
                className="shrink-0 inline-flex items-center gap-1 rounded-md border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#151b19] px-2 py-1 text-[11px] font-semibold text-[#141816] dark:text-[#eef2f0] hover:border-teal-500/60"
              >
                {copiedKey === 'bedrock' ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                <span>{copiedKey === 'bedrock' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-[#d6dad2] dark:border-[#2a3530] bg-white/70 dark:bg-[#0b0e0d]/70 px-3 py-1.5">
              <div className="min-w-0 text-[11px]">
                <span className="text-[#7a847e] mr-1.5">Direct IP:</span>
                <code className="font-mono font-semibold text-[#141816] dark:text-[#eef2f0] break-all">
                  {SERVER_ADDRESSES.bedrockFallbackAddress}
                </code>
              </div>
              <button
                type="button"
                onClick={() => copyText(SERVER_ADDRESSES.bedrockFallbackAddress, 'bedrockFallback')}
                className="shrink-0 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-500/15"
              >
                {copiedKey === 'bedrockFallback' ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                <span>{copiedKey === 'bedrockFallback' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p className="text-xs text-[#525c57] dark:text-[#94a39c] leading-relaxed">
              Sign in with your exact Xbox gamertag. When linking your account on this website, enter your gamertag without the leading dot.
            </p>
          </div>
        </div>
      </section>

      {/* Read-Only Friend Viewer Link */}
      {!isViewer && viewerUrl && (
        <section
          aria-label="Read-Only Friend Viewer Link"
          className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-700 dark:text-sky-300">
              <Link2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
                Read-Only Friend Viewer Link
              </h2>
              <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
                Share this URL with friends to let them inspect TPS, online players, world map, and inventory — with all admin controls locked server-side.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              readOnly
              aria-label="Read-only friend viewer link"
              value={viewerUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="flex-1 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] px-3.5 py-2.5 text-xs font-mono text-[#141816] dark:text-[#eef2f0]"
            />
            <button
              type="button"
              onClick={() => copyText(viewerUrl, 'viewer')}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-700/25 dark:border-sky-400/35 bg-sky-50 dark:bg-sky-500/15 px-4 py-2 text-xs font-bold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-500/25 transition-colors whitespace-nowrap"
            >
              {copiedKey === 'viewer' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copiedKey === 'viewer' ? 'Copied Link' : 'Copy Friend Link'}</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
};

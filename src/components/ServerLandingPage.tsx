import React, { useState } from 'react';
import {
  ArchiveRestore,
  ArrowRight,
  Check,
  Compass,
  Copy,
  Gamepad2,
  Globe,
  LogIn,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
  Terminal,
  UserPlus,
  Users,
} from 'lucide-react';
import type { AuthUserProfile, PublicServerSummary } from '../types/server';
import type { ThemeMode } from '../hooks/useTheme';
import { formatIstDateTime } from '../utils/istTime';
import { SERVER_ADDRESSES } from '../utils/serverAddresses';
import { PWAInstallButton } from './PWAInstallButton';

interface ServerLandingPageProps {
  /** True when rendered inside the logged-in workspace (clicking top-left icon). */
  embedded?: boolean;
  serverInfo: PublicServerSummary;
  user: AuthUserProfile | null;
  bridgeLinked: boolean;
  ledgerWindowMinutes: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onEnterConsole?: () => void;
  onOpenMap?: () => void;
  onOpenOwnerBridge?: () => void;
  profileMenuSlot?: React.ReactNode;
}

export const ServerLandingPage: React.FC<ServerLandingPageProps> = ({
  embedded = false,
  serverInfo,
  user,
  bridgeLinked,
  ledgerWindowMinutes,
  theme,
  onToggleTheme,
  onOpenAuth,
  onEnterConsole,
  onOpenMap,
  onOpenOwnerBridge,
  profileMenuSlot,
}) => {
  const [copiedAddr, setCopiedAddr] = useState<'java' | 'bedrock' | 'bedrockFallback' | null>(null);
  const copyAddr = async (val: string, key: 'java' | 'bedrock' | 'bedrockFallback') => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedAddr(key);
      setTimeout(() => setCopiedAddr(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };
  const isOnline = serverInfo.status === 'ONLINE';
  const isBooting = serverInfo.status === 'BOOTING';

  const statusDot = isOnline
    ? 'bg-emerald-500 dark:bg-emerald-400'
    : isBooting
      ? 'bg-amber-500 dark:bg-amber-400'
      : 'bg-rose-500 dark:bg-rose-400';

  const statusLabel = isOnline
    ? 'Online'
    : isBooting
      ? 'Starting Up'
      : 'Offline';

  return (
    <div
      className={
        embedded
          ? 'w-full space-y-6 pb-8'
          : 'min-h-[100dvh] w-full bg-[#f4f5f2] dark:bg-[#0b0e0d] text-[#141816] dark:text-[#eef2f0] transition-colors flex flex-col'
      }
    >
      {/* Public Navbar (only when viewing the cover page unauthenticated) */}
      {!embedded && (
        <header className="sticky top-0 z-30 border-b border-[#e2e5df]/90 dark:border-[#232c28]/90 bg-white/85 dark:bg-[#0f1412]/85 backdrop-blur-md">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="./pwa-192x192.png"
                onError={(e) => {
                  e.currentTarget.src = './icon.svg';
                }}
                alt="MC 26.3 Server"
                className="h-9 w-9 rounded-xl shadow-sm shrink-0 object-cover border border-black/5 dark:border-white/10"
              />
              <div className="min-w-0">
                <div className="text-sm font-extrabold tracking-tight truncate">
                  MC 26.3 SMP
                </div>
                <div className="text-[11px] font-medium text-[#525c57] dark:text-[#94a39c] truncate">
                  Java &amp; Bedrock Crossplay
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#17201d] text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white transition-colors"
              >
                {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </button>

              {user ? (
                <>
                  {onEnterConsole && (
                    <button
                      type="button"
                      onClick={onEnterConsole}
                      className="mc-btn-sheen hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 px-3.5 py-2 text-xs font-bold text-white dark:text-[#07110e] shadow-sm"
                    >
                      <Terminal className="h-3.5 w-3.5" />
                      <span>Open Console</span>
                    </button>
                  )}
                  {profileMenuSlot}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('login')}
                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-3.5 py-2 text-xs font-bold text-[#141816] dark:text-[#eef2f0] hover:bg-[#f4f5f2] dark:hover:bg-[#1c2521]"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>Sign In</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('register')}
                    className="mc-btn-sheen hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 px-3.5 py-2 text-xs font-bold text-white dark:text-[#07110e] shadow-sm"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Create Account</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </header>
      )}

      {/* Hero Section */}
      {(() => {
        const ContentWrapper = embedded ? 'div' : 'main';
        return (
          <ContentWrapper className={embedded ? 'w-full space-y-6' : 'flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-12'}>
        <section className="relative overflow-hidden rounded-3xl border border-[#dfe4dc] dark:border-[#232c28] bg-white dark:bg-[#121816] p-6 sm:p-10 lg:p-12 shadow-sm">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-teal-500/12 dark:bg-teal-400/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-emerald-500/10 dark:bg-emerald-400/8 blur-3xl"
          />

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#d6dad2] dark:border-[#2a3530] bg-[#f6f7f4] dark:bg-[#17201d] px-3 py-1.5 text-xs font-semibold">
                <span className="relative flex h-2.5 w-2.5">
                  {isOnline && (
                    <span
                      className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${statusDot}`}
                    />
                  )}
                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${statusDot}`} />
                </span>
                <span className="text-[#141816] dark:text-[#eef2f0]">{statusLabel}</span>
                <span className="text-[#7a847e]">·</span>
                <span className="font-mono text-[#525c57] dark:text-[#94a39c]">
                  {serverInfo.online}/{serverInfo.max} online
                </span>
                <span className="text-[#7a847e] hidden sm:inline">·</span>
                <span className="font-mono text-teal-700 dark:text-teal-300 hidden sm:inline">
                  {serverInfo.version}
                </span>
              </div>

              <div className="flex items-start gap-4">
                <img
                  src="./pwa-192x192.png"
                  onError={(e) => {
                    e.currentTarget.src = './icon.svg';
                  }}
                  alt="Server icon"
                  className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl shadow-md shrink-0 object-cover border border-black/5 dark:border-white/10"
                />
                <div className="space-y-1.5 min-w-0">
                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#141816] dark:text-white leading-[1.08]">
                    Our Crossplay Survival World
                  </h1>
                  <p className="text-sm sm:text-base text-[#525c57] dark:text-[#9aa9a2] leading-relaxed max-w-xl">
                    {serverInfo.motd ||
                      'A private, community-driven Minecraft 26.3 Fabric SMP welcoming both Java and Bedrock players under one shared roof.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {user || embedded ? (
                  <>
                    {onEnterConsole && (
                      <button
                        type="button"
                        onClick={onEnterConsole}
                        className="mc-btn-sheen min-h-[46px] inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 px-5 py-2.5 text-sm font-bold text-white dark:text-[#07110e] shadow-sm"
                      >
                        <Terminal className="h-4 w-4" />
                        <span>Open Console</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                    {onOpenMap && (
                      <button
                        type="button"
                        onClick={onOpenMap}
                        className="min-h-[46px] inline-flex items-center gap-2 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#18211e] px-5 py-2.5 text-sm font-bold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eaede7] dark:hover:bg-[#1f2a26]"
                      >
                        <Compass className="h-4 w-4 text-teal-700 dark:text-teal-300" />
                        <span>Explore 3D Map</span>
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('login')}
                      className="mc-btn-sheen min-h-[46px] inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 px-5 py-2.5 text-sm font-bold text-white dark:text-[#07110e] shadow-sm"
                    >
                      <LogIn className="h-4 w-4" />
                      <span>Player Sign In</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('register')}
                      className="min-h-[46px] inline-flex items-center gap-2 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#18211e] px-5 py-2.5 text-sm font-bold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eaede7] dark:hover:bg-[#1f2a26]"
                    >
                      <UserPlus className="h-4 w-4 text-teal-700 dark:text-teal-300" />
                      <span>Create Account</span>
                    </button>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#525c57] dark:text-[#94a39c] pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                  Player account portal
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Gamepad2 className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                  Java &amp; Bedrock (Floodgate)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ArchiveRestore className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                  {ledgerWindowMinutes}-minute grief audit logs
                </span>
              </div>
            </div>

            {/* Clean Public Status Overview Card (no console buttons or secrets) */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#0e1312] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#525c57] dark:text-[#8ea198]">
                    World Pulse
                  </span>
                  <span className="text-[11px] font-mono text-[#7a847e]">
                    {serverInfo.updatedAt
                      ? formatIstDateTime(serverInfo.updatedAt, { includeSeconds: false })
                      : 'Ready'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-white dark:bg-[#151b19] p-3.5">
                    <div className="text-[11px] font-semibold text-[#7a847e]">Players</div>
                    <div className="mt-1 text-2xl font-extrabold font-mono tabular-nums text-[#141816] dark:text-white">
                      {serverInfo.online}
                      <span className="text-sm font-medium text-[#7a847e]">/{serverInfo.max}</span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-white dark:bg-[#151b19] p-3.5">
                    <div className="text-[11px] font-semibold text-[#7a847e]">Performance</div>
                    <div className="mt-1 text-2xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      {serverInfo.tps !== null ? `${serverInfo.tps.toFixed(1)}` : '—'}
                      <span className="text-xs font-semibold text-[#7a847e] ml-1">TPS</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-white dark:bg-[#151b19] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#7a847e]">
                    <span>Server Addresses</span>
                    <span className="font-mono text-teal-700 dark:text-teal-300">Crossplay</span>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-[#f4f5f2] dark:bg-[#0f1513] border border-[#e2e5df] dark:border-[#232c28] px-2.5 py-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Globe className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                        <span className="font-semibold text-[#525c57] dark:text-[#94a39c] shrink-0">Java</span>
                        <code className="font-mono font-bold text-[#141816] dark:text-sky-300 truncate">
                          {SERVER_ADDRESSES.javaHost}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyAddr(SERVER_ADDRESSES.javaHost, 'java')}
                        aria-label="Copy Java server address"
                        className="shrink-0 p-1 rounded-md text-[#525c57] dark:text-[#94a39c] hover:text-teal-700 dark:hover:text-teal-300"
                      >
                        {copiedAddr === 'java' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-[#f4f5f2] dark:bg-[#0f1513] border border-[#e2e5df] dark:border-[#232c28] px-2.5 py-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Smartphone className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                        <span className="font-semibold text-[#525c57] dark:text-[#94a39c] shrink-0">PE</span>
                        <code className="font-mono font-bold text-[#141816] dark:text-teal-300 truncate">
                          {SERVER_ADDRESSES.bedrockAddress}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyAddr(SERVER_ADDRESSES.bedrockAddress, 'bedrock')}
                        aria-label="Copy Bedrock server address"
                        className="shrink-0 p-1 rounded-md text-[#525c57] dark:text-[#94a39c] hover:text-teal-700 dark:hover:text-teal-300"
                      >
                        {copiedAddr === 'bedrock' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-[#f4f5f2]/70 dark:bg-[#0f1513]/70 border border-dashed border-[#e2e5df] dark:border-[#232c28] px-2.5 py-1">
                      <div className="flex items-center gap-1.5 min-w-0 text-[11px]">
                        <span className="text-[#7a847e] shrink-0">Alt IP</span>
                        <code className="font-mono font-semibold text-[#141816] dark:text-[#eef2f0] truncate">
                          {SERVER_ADDRESSES.bedrockFallbackAddress}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyAddr(SERVER_ADDRESSES.bedrockFallbackAddress, 'bedrockFallback')}
                        aria-label="Copy Bedrock fallback IP"
                        className="shrink-0 p-0.5 rounded-md text-[#525c57] dark:text-[#94a39c] hover:text-teal-700 dark:hover:text-teal-300"
                      >
                        {copiedAddr === 'bedrockFallback' ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                      </button>
                    </div>
                  </div>
                </div>

                {serverInfo.players.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-[#7a847e]">Currently Online</div>
                    <div className="flex flex-wrap gap-1.5">
                      {serverInfo.players.slice(0, 8).map((name) => (
                        <span
                          key={name}
                          className="rounded-lg border border-emerald-500/25 bg-emerald-50 dark:bg-emerald-500/12 px-2.5 py-1 text-xs font-mono font-semibold text-emerald-800 dark:text-emerald-300"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {!embedded && (
                  <div className="pt-1">
                    <PWAInstallButton compact />
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Server Highlights Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              icon: Users,
              title: 'Joined Players Only',
              body: 'Accounts are reserved strictly for members who have stepped into the world at least once — both Java players and Bedrock players (enter your gamertag without the leading dot).',
            },
            {
              icon: Compass,
              title: 'Full-Screen 3D World Map',
              body: 'Switch between Live World and Drive snapshots, inspect blocks, follow player trails, and fly freely around explored regions in full-screen spectator mode.',
            },
            {
              icon: ArchiveRestore,
              title: 'Rolling Snapshots & Audit',
              body: `Every backup snapshot records player inventories, map positions, and a complete ${ledgerWindowMinutes}-minute Ledger log so admins can verify exactly what happened.`,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.title}
                className="rounded-2xl border border-[#e2e5df] dark:border-[#232c28] bg-white dark:bg-[#151b19] p-5 space-y-2.5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700/10 dark:bg-teal-400/15 border border-teal-700/15 dark:border-teal-400/20 text-teal-700 dark:text-teal-300">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-[#141816] dark:text-white">{card.title}</h2>
                <p className="text-xs sm:text-sm leading-relaxed text-[#525c57] dark:text-[#94a39c]">
                  {card.body}
                </p>
              </article>
            );
          })}
        </section>

        {/* How Account Verification Works */}
        <section className="rounded-2xl border border-[#e2e5df] dark:border-[#232c28] bg-white dark:bg-[#151b19] p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#141816] dark:text-white">
                How to Get Your Account
              </h2>
              <p className="text-xs sm:text-sm text-[#525c57] dark:text-[#94a39c] mt-0.5">
                Simple, verified, and zero confusing setup links.
              </p>
            </div>
            {!user && !embedded && (
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 px-3.5 py-1.5 text-xs font-bold text-teal-800 dark:text-teal-300"
              >
                <span>Start Registration</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                step: '01',
                title: 'Join the World Once',
                desc: 'Hop in on Java or Bedrock at least once so your player profile is registered on the server.',
              },
              {
                step: '02',
                title: 'Enter Your Minecraft Name',
                desc: 'Choose Java or Bedrock and enter your in-game username (Bedrock players omit the leading dot).',
              },
              {
                step: '03',
                title: 'Sync with Discord',
                desc: 'Press Authorize in Discord to sign straight in. Change your Minecraft name anytime with /mcname in Discord.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-4 space-y-1.5"
              >
                <div className="text-xs font-mono font-extrabold text-teal-700 dark:text-teal-400">
                  {item.step}
                </div>
                <div className="text-sm font-bold text-[#141816] dark:text-white">{item.title}</div>
                <p className="text-xs leading-relaxed text-[#525c57] dark:text-[#94a39c]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
          </ContentWrapper>
        );
      })()}

      {!embedded && (
        <footer className="border-t border-[#e2e5df] dark:border-[#232c28] bg-white/60 dark:bg-[#0e1312]/60">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#525c57] dark:text-[#8ea198]">
            <div className="flex items-center gap-2">
              <img
                src="./pwa-192x192.png"
                onError={(e) => {
                  e.currentTarget.src = './icon.svg';
                }}
                alt=""
                className="h-5 w-5 rounded-md object-cover"
              />
              <span>MC 26.3 Crossplay Server Portal</span>
              {!bridgeLinked && (
                <span className="text-[11px] text-amber-700 dark:text-amber-300">
                  · Awaiting owner bridge link
                </span>
              )}
            </div>
            {onOpenOwnerBridge && (
              <button
                type="button"
                onClick={onOpenOwnerBridge}
                className="text-[11px] font-semibold text-[#7a847e] hover:text-teal-700 dark:hover:text-teal-300 transition-colors"
              >
                Owner Connection Settings
              </button>
            )}
          </div>
        </footer>
      )}
    </div>
  );
};

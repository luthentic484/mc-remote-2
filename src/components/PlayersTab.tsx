import React, { useState } from 'react';
import {
  Ban,
  Shield,
  ShieldOff,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import type { ActionName, ServerState } from '../types/server';
import { isBedrockPlayer } from '../utils/consoleFormat';
import { ConfirmModal } from './ConfirmModal';

interface PlayersTabProps {
  state: ServerState;
  onAction: (action: ActionName, cmd?: string) => Promise<void> | void;
}

export const PlayersTab: React.FC<PlayersTabProps> = ({ state, onAction }) => {
  const [targetUser, setTargetUser] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [banTarget, setBanTarget] = useState<string | null>(null);

  const sendModCmd = async (cmd: string, clearInput = false) => {
    await onAction('cmd', cmd);
    if (clearInput) {
      setTargetUser('');
      setFormError(null);
    }
  };

  const handleTargetedAction = async (prefix: string) => {
    const clean = targetUser.trim();
    if (!clean) {
      setFormError('Enter a Java or Bedrock username first.');
      return;
    }
    setFormError(null);
    if (prefix === 'ban') {
      setBanTarget(clean);
      return;
    }
    await sendModCmd(`${prefix} ${clean}`, true);
  };

  return (
    <div className="space-y-4">
      {/* Live Online Players */}
      <section
        aria-label="Online players"
        className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <Users className="h-4.5 w-4.5 text-teal-700 dark:text-teal-400" />
            <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
              Online Players
            </h2>
          </div>
          <span className="text-xs sm:text-sm font-mono font-semibold tabular-nums text-[#525c57] dark:text-[#94a39c]">
            {state.online} / {state.max} · {state.auth}
          </span>
        </div>

        {state.players.length > 0 ? (
          <div className="divide-y divide-[#e2e5df] dark:divide-[#232c28]">
            {state.players.map((player) => {
              const bedrock = isBedrockPlayer(player);
              return (
                <div
                  key={player}
                  className="py-4 first:pt-1 last:pb-1 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-xs font-bold ${
                        bedrock
                          ? 'border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300'
                          : 'border-blue-700/25 dark:border-sky-400/35 bg-blue-50 dark:bg-sky-500/15 text-blue-800 dark:text-sky-300'
                      }`}
                    >
                      {bedrock ? '[Bedrock]' : '[Java]'}
                    </span>
                    <span className="text-base font-mono font-bold text-[#141816] dark:text-white truncate">
                      {player}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => sendModCmd(`op ${player}`)}
                      className="min-h-[40px] rounded-xl border border-emerald-700/25 dark:border-emerald-400/35 bg-emerald-50 dark:bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 transition-colors"
                    >
                      OP
                    </button>
                    <button
                      type="button"
                      onClick={() => sendModCmd(`deop ${player}`)}
                      className="min-h-[40px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-3 py-1.5 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29] transition-colors"
                    >
                      De-OP
                    </button>
                    <button
                      type="button"
                      onClick={() => sendModCmd(`gamemode survival ${player}`)}
                      className="min-h-[40px] rounded-xl border border-sky-700/25 dark:border-sky-400/35 bg-sky-50 dark:bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-500/25 transition-colors"
                    >
                      Survival
                    </button>
                    <button
                      type="button"
                      onClick={() => sendModCmd(`gamemode creative ${player}`)}
                      className="min-h-[40px] rounded-xl border border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 px-3 py-1.5 text-xs font-bold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25 transition-colors"
                    >
                      Creative
                    </button>
                    <button
                      type="button"
                      onClick={() => sendModCmd(`kick ${player}`)}
                      className="min-h-[40px] rounded-xl border border-amber-700/25 dark:border-amber-400/35 bg-amber-50 dark:bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/25 transition-colors"
                    >
                      Kick
                    </button>
                    <button
                      type="button"
                      onClick={() => setBanTarget(player)}
                      className="min-h-[40px] rounded-xl border border-rose-700/25 dark:border-rose-400/35 bg-rose-50 dark:bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-800 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/25 transition-colors"
                    >
                      Ban
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#111614] py-8 text-center text-sm text-[#525c57] dark:text-[#94a39c]">
            No players are currently connected.
          </div>
        )}
      </section>

      {/* Whitelist & Moderation Card */}
      <section
        aria-label="Whitelist and moderation"
        className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-4 sm:p-5 space-y-4"
      >
        <div>
          <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
            Whitelist &amp; Moderation
          </h2>
          <p className="text-xs sm:text-sm text-[#525c57] dark:text-[#94a39c] mt-1">
            Add or remove Java and Floodgate Bedrock usernames, or toggle whitelist enforcement.
          </p>
        </div>

        <div>
          <label
            htmlFor="wl-username"
            className="block text-xs sm:text-sm font-semibold text-[#141816] dark:text-[#eef2f0] mb-1.5"
          >
            Player Username
          </label>
          <input
            id="wl-username"
            type="text"
            value={targetUser}
            onChange={(e) => {
              setTargetUser(e.target.value);
              if (formError) setFormError(null);
            }}
            placeholder="e.g. Luth or Nav_desu"
            className="w-full max-w-md min-h-[46px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] px-3.5 py-2.5 text-sm font-mono text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
          />
          {formError && (
            <p role="alert" className="mt-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400">
              {formError}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleTargetedAction('whitelist add')}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-700/25 dark:border-sky-400/35 bg-blue-50 dark:bg-sky-500/15 px-3.5 py-2 text-xs font-bold text-blue-800 dark:text-sky-300 hover:bg-blue-100 dark:hover:bg-sky-500/25 transition-colors whitespace-nowrap"
          >
            <UserPlus className="h-4 w-4 shrink-0" />
            <span>+ Java WL</span>
          </button>

          <button
            type="button"
            onClick={() => handleTargetedAction('fwhitelist add')}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 px-3.5 py-2 text-xs font-bold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25 transition-colors whitespace-nowrap"
          >
            <UserPlus className="h-4 w-4 shrink-0" />
            <span>+ Bedrock WL</span>
          </button>

          <button
            type="button"
            onClick={() => handleTargetedAction('whitelist remove')}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-3.5 py-2 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29] transition-colors whitespace-nowrap"
          >
            <UserMinus className="h-4 w-4 shrink-0" />
            <span>- Java WL</span>
          </button>

          <button
            type="button"
            onClick={() => handleTargetedAction('fwhitelist remove')}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-3.5 py-2 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29] transition-colors whitespace-nowrap"
          >
            <UserMinus className="h-4 w-4 shrink-0" />
            <span>- Bedrock WL</span>
          </button>

          <button
            type="button"
            onClick={() => handleTargetedAction('ban')}
            className="col-span-2 sm:col-span-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-700/25 dark:border-rose-400/35 bg-rose-50 dark:bg-rose-500/15 px-3.5 py-2 text-xs font-bold text-rose-800 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/25 transition-colors whitespace-nowrap"
          >
            <Ban className="h-4 w-4 shrink-0" />
            <span>Ban</span>
          </button>
        </div>

        <div className="pt-4 border-t border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => sendModCmd('whitelist on')}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-700/25 dark:border-emerald-400/35 bg-emerald-50 dark:bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 transition-colors whitespace-nowrap"
          >
            <Shield className="h-4 w-4" />
            <span>Whitelist ON</span>
          </button>
          <button
            type="button"
            onClick={() => sendModCmd('whitelist off')}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-amber-700/25 dark:border-amber-400/35 bg-amber-50 dark:bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/25 transition-colors whitespace-nowrap"
          >
            <ShieldOff className="h-4 w-4" />
            <span>Whitelist OFF</span>
          </button>
          <button
            type="button"
            onClick={() => sendModCmd('whitelist list')}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-3.5 py-2 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29] transition-colors whitespace-nowrap"
          >
            <UserCheck className="h-4 w-4 text-sky-700 dark:text-sky-400" />
            <span>Show Whitelist</span>
          </button>
          <span className="text-xs text-[#525c57] dark:text-[#94a39c] sm:ml-auto">
            Floodgate supports add/remove (no fwhitelist list).
          </span>
        </div>
      </section>

      <ConfirmModal
        open={banTarget !== null}
        title={`Ban ${banTarget ?? ''}?`}
        description={`This will immediately kick and ban "${banTarget ?? ''}" from joining the server until pardoned from console.`}
        confirmLabel="Ban Player"
        tone="danger"
        onCancel={() => setBanTarget(null)}
        onConfirm={async () => {
          if (!banTarget) return;
          const target = banTarget;
          setBanTarget(null);
          await sendModCmd(`ban ${target}`, target === targetUser.trim());
        }}
      />
    </div>
  );
};

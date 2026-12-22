import React from 'react';
import {
  Bell,
  Boxes,
  CalendarClock,
  Gamepad2,
  Lock,
  MemoryStick,
  Network,
} from 'lucide-react';
import type {
  ActionName,
  ModSearchHit,
  ScheduleConfig,
  ServerSettings,
  ServerState,
  ServerSubTabId,
} from '../types/server';
import { ModsTab } from './ModsTab';
import { NetworkTab } from './NetworkTab';
import { GameplayTab } from './GameplayTab';
import { RuntimeTab } from './RuntimeTab';
import { AutomationTab } from './AutomationTab';
import { DiscordTab } from './DiscordTab';

interface ServerTabProps {
  subTab: ServerSubTabId;
  onChangeSubTab: (next: ServerSubTabId) => void;
  state: ServerState;
  settings: ServerSettings | null;
  schedules: ScheduleConfig | null;
  loadingSettings: boolean;
  savingSettings: boolean;
  savingSchedules: boolean;
  modResults: ModSearchHit[];
  searchingMods: boolean;
  modBusy: boolean;
  onSearchMods: (query: string) => void;
  onModOp: (op: 'install' | 'toggle' | 'remove', value: string) => Promise<void>;
  onReloadSettings: () => void;
  onSaveSettings: (next: ServerSettings, restart: boolean) => Promise<void>;
  onSaveSchedules: (next: ScheduleConfig) => Promise<void>;
  onAction: (action: ActionName, cmd?: string) => Promise<void> | void;
}

const SERVER_SUBTABS: readonly {
  id: ServerSubTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}[] = [
  { id: 'mods', label: 'Mods', icon: Boxes },
  { id: 'network', label: 'Network', icon: Network },
  { id: 'world', label: 'Gameplay', icon: Gamepad2, adminOnly: true },
  { id: 'runtime', label: 'JVM & Idle', icon: MemoryStick, adminOnly: true },
  { id: 'schedules', label: 'Automation', icon: CalendarClock, adminOnly: true },
  { id: 'discord', label: 'Discord', icon: Bell, adminOnly: true },
];

export const ServerTab: React.FC<ServerTabProps> = ({
  subTab,
  onChangeSubTab,
  state,
  settings,
  schedules,
  loadingSettings,
  savingSettings,
  savingSchedules,
  modResults,
  searchingMods,
  modBusy,
  onSearchMods,
  onModOp,
  onReloadSettings,
  onSaveSettings,
  onSaveSchedules,
  onAction,
}) => {
  const isViewer = state.role === 'viewer';

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-2">
        <div
          role="tablist"
          aria-label="Server configuration sections"
          className="grid grid-cols-3 sm:grid-cols-6 gap-1.5"
        >
          {SERVER_SUBTABS.map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            const locked = Boolean(item.adminOnly && isViewer);
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeSubTab(item.id)}
                className={`relative min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition-all active:scale-95 ${
                  active
                    ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-[#0b0e0d] shadow-xs'
                    : 'bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
                {locked && (
                  <Lock className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div key={subTab} className="mc-anim-fade">
        {subTab === 'mods' && (
          <ModsTab
            state={state}
            modResults={modResults}
            searchingMods={searchingMods}
            modBusy={modBusy}
            onSearchMods={onSearchMods}
            onModOp={onModOp}
          />
        )}

        {subTab === 'network' && (
          <NetworkTab
            state={state}
            onAction={onAction}
            viewerUrl={state.viewer_url}
          />
        )}

        {subTab === 'world' && (
          <GameplayTab
            settings={settings}
            loading={loadingSettings}
            saving={savingSettings}
            serverStatus={state.status}
            onReload={onReloadSettings}
            onSave={onSaveSettings}
            isViewer={isViewer}
          />
        )}

        {subTab === 'runtime' && (
          <RuntimeTab
            state={state}
            settings={settings}
            loading={loadingSettings}
            saving={savingSettings}
            onReload={onReloadSettings}
            onSave={onSaveSettings}
            isViewer={isViewer}
          />
        )}

        {subTab === 'schedules' && (
          <AutomationTab
            schedules={schedules}
            saving={savingSchedules}
            onSave={onSaveSchedules}
            isViewer={isViewer}
          />
        )}

        {subTab === 'discord' && (
          <DiscordTab
            settings={settings}
            loading={loadingSettings}
            saving={savingSettings}
            onReload={onReloadSettings}
            onSave={onSaveSettings}
            onTestDiscord={() => onAction('discord_test')}
            isViewer={isViewer}
          />
        )}
      </div>
    </div>
  );
};

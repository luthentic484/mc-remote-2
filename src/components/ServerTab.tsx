import React, { useEffect } from 'react';
import {
  Bell,
  Boxes,
  CalendarClock,
  Gamepad2,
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
  const visibleSubTabs = isViewer
    ? SERVER_SUBTABS.filter((item) => !item.adminOnly)
    : SERVER_SUBTABS;

  useEffect(() => {
    if (isViewer && SERVER_SUBTABS.some((item) => item.id === subTab && item.adminOnly)) {
      onChangeSubTab('mods');
    }
  }, [isViewer, subTab, onChangeSubTab]);

  const activeSubIdx = Math.max(
    0,
    visibleSubTabs.findIndex((item) => item.id === subTab),
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-[#e9ece7] dark:bg-[#0f1412] border border-[#dfe3dc] dark:border-[#212b27] p-1">
        <div
          role="tablist"
          aria-label="Server configuration sections"
          className={`relative grid gap-1 ${
            visibleSubTabs.length <= 2 ? 'grid-cols-2' : 'grid-cols-3 sm:grid-cols-6'
          }`}
        >
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 left-0 rounded-lg bg-white dark:bg-[#19221f] shadow-xs border border-[#d6dad2]/80 dark:border-[#2b3833] transition-transform duration-300 mc-spring-transition ${
              visibleSubTabs.length <= 2
                ? 'block w-[calc((100%-4px)/2)]'
                : 'hidden sm:block w-[calc((100%-20px)/6)]'
            }`}
            style={{
              transform: `translate3d(calc(${activeSubIdx} * (100% + 4px)), 0, 0)`,
            }}
          />
          {visibleSubTabs.map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeSubTab(item.id)}
                className={`relative z-10 min-h-[42px] sm:min-h-[38px] flex items-center justify-center gap-1.5 rounded-lg px-2 sm:px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-white dark:bg-[#19221f] sm:bg-transparent sm:dark:bg-transparent text-[#141816] dark:text-white shadow-xs sm:shadow-none border border-[#d6dad2]/80 dark:border-[#2b3833] sm:border-transparent sm:dark:border-transparent'
                    : 'text-[#525c57] dark:text-[#8ea198] hover:text-[#141816] dark:hover:text-[#eef2f0] border border-transparent'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                    active ? 'text-teal-700 dark:text-teal-400' : 'opacity-75'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div key={subTab} className="mc-anim-fade-up">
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

        {!isViewer && subTab === 'world' && (
          <GameplayTab
            settings={settings}
            loading={loadingSettings}
            saving={savingSettings}
            serverStatus={state.status}
            onReload={onReloadSettings}
            onSave={onSaveSettings}
            isViewer={false}
          />
        )}

        {!isViewer && subTab === 'runtime' && (
          <RuntimeTab
            state={state}
            settings={settings}
            loading={loadingSettings}
            saving={savingSettings}
            onReload={onReloadSettings}
            onSave={onSaveSettings}
            isViewer={false}
          />
        )}

        {!isViewer && subTab === 'schedules' && (
          <AutomationTab
            schedules={schedules}
            saving={savingSchedules}
            onSave={onSaveSchedules}
            isViewer={false}
          />
        )}

        {!isViewer && subTab === 'discord' && (
          <DiscordTab
            settings={settings}
            loading={loadingSettings}
            saving={savingSettings}
            onReload={onReloadSettings}
            onSave={onSaveSettings}
            onTestDiscord={() => onAction('discord_test')}
            onTestChatArchive={() => onAction('chat_archive_test')}
            isViewer={false}
          />
        )}
      </div>
    </div>
  );
};

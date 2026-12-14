import React from 'react';
import {
  Activity,
  ArchiveRestore,
  Boxes,
  Sliders,
  Terminal,
  Users,
} from 'lucide-react';
import type { TabId } from '../types/server';

interface MobileNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

const MOBILE_TABS: {
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'console', label: 'Console', icon: Terminal },
  { id: 'health', label: 'Health', icon: Activity },
  { id: 'players', label: 'Players', icon: Users },
  { id: 'mods', label: 'Mods', icon: Boxes },
  { id: 'settings', label: 'Settings', icon: Sliders },
  { id: 'backups', label: 'Backups', icon: ArchiveRestore },
];

export const MobileNav: React.FC<MobileNavProps> = ({ activeTab, onSelectTab }) => {
  return (
    <nav
      aria-label="Mobile server navigation"
      className="min-[841px]:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#111614]/95 backdrop-blur-md border-t border-[#e2e5df] dark:border-[#232c28] px-1.5 pt-0.5 pb-[max(0.25rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,0,0,0.08)]"
    >
      <div className="grid grid-cols-6 items-center h-[58px]">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                active
                  ? 'text-teal-700 dark:text-teal-400 font-bold'
                  : 'text-[#525c57] dark:text-[#94a39c] font-medium hover:text-[#141816] dark:hover:text-white'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-0.5 rounded-full bg-teal-700 dark:bg-teal-400"
                />
              )}
              <Icon className="h-[19px] w-[19px] shrink-0" />
              <span className="text-[11px] tracking-tight truncate max-w-full">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

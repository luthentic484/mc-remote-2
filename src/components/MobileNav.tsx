import React, { useRef } from 'react';
import {
  Activity,
  ArchiveRestore,
  Boxes,
  Map as MapIcon,
  Sliders,
  Terminal,
  Users,
} from 'lucide-react';
import type { TabId } from '../types/server';
import { getTabIndex } from '../utils/swipeGestures';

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
  { id: 'map', label: 'Map', icon: MapIcon },
  { id: 'mods', label: 'Mods', icon: Boxes },
  { id: 'settings', label: 'Settings', icon: Sliders },
  { id: 'backups', label: 'Backups', icon: ArchiveRestore },
];

export const MobileNav: React.FC<MobileNavProps> = ({ activeTab, onSelectTab }) => {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const scrubStartXRef = useRef<number | null>(null);
  const scrubbingRef = useRef(false);
  const activeIdx = getTabIndex(activeTab);

  const pickTabFromClientX = (clientX: number) => {
    const grid = gridRef.current;
    if (!grid) return;
    const rect = grid.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(0.999, (clientX - rect.left) / rect.width));
    const idx = Math.floor(ratio * MOBILE_TABS.length);
    const target = MOBILE_TABS[idx];
    if (target && target.id !== activeTab) {
      onSelectTab(target.id);
    }
  };

  return (
    <nav
      aria-label="Mobile server navigation"
      data-swipe-ignore="true"
      className="min-[841px]:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#111614]/95 backdrop-blur-md border-t border-[#e2e5df] dark:border-[#232c28] px-1.5 pt-0.5 pb-[max(0.25rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,0,0,0.08)]"
    >
      <div
        ref={gridRef}
        onTouchStart={(e) => {
          if (e.touches.length !== 1) return;
          scrubStartXRef.current = e.touches[0].clientX;
          scrubbingRef.current = false;
        }}
        onTouchMove={(e) => {
          if (e.touches.length !== 1 || scrubStartXRef.current === null) return;
          const curX = e.touches[0].clientX;
          if (!scrubbingRef.current && Math.abs(curX - scrubStartXRef.current) > 12) {
            scrubbingRef.current = true;
          }
          if (scrubbingRef.current) {
            pickTabFromClientX(curX);
          }
        }}
        onTouchEnd={() => {
          scrubStartXRef.current = null;
          scrubbingRef.current = false;
        }}
        onTouchCancel={() => {
          scrubStartXRef.current = null;
          scrubbingRef.current = false;
        }}
        className="relative grid grid-cols-7 items-center h-[58px] touch-pan-y select-none"
      >
        {/* Sliding Spring Top Bar + Active Glow Track */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-[14.285714%] transition-transform duration-300 mc-spring-transition flex justify-center"
          style={{ transform: `translate3d(${activeIdx * 100}%, 0, 0)` }}
        >
          <span className="h-[2.5px] w-7 rounded-full bg-teal-700 dark:bg-teal-400 shadow-[0_1px_8px_rgba(20,184,166,0.55)]" />
        </div>

        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 transition-all duration-200 mc-spring-transition active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                active
                  ? 'text-teal-700 dark:text-teal-400 font-bold'
                  : 'text-[#525c57] dark:text-[#94a39c] font-medium hover:text-[#141816] dark:hover:text-white'
              }`}
            >
              <span
                className={`flex items-center justify-center rounded-xl px-2.5 py-1 transition-all duration-200 mc-spring-transition ${
                  active
                    ? 'bg-teal-700/10 dark:bg-teal-400/15 -translate-y-[1px]'
                    : 'bg-transparent'
                }`}
              >
                <Icon
                  className={`h-[19px] w-[19px] shrink-0 transition-transform duration-200 mc-spring-transition ${
                    active ? 'scale-110' : 'scale-100'
                  }`}
                />
              </span>
              <span className="text-[10px] leading-tight tracking-tight truncate max-w-full">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

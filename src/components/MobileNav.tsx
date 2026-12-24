import React, { useRef } from 'react';
import type { TabId } from '../types/server';
import { getVisibleNavItems } from '../utils/navConfig';
import { getAdjacentTab } from '../utils/swipeGestures';

interface MobileNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  role?: 'admin' | 'viewer';
}

export const MobileNav: React.FC<MobileNavProps> = ({
  activeTab,
  onSelectTab,
  role,
}) => {
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipedRef = useRef(false);

  const visibleTabs = getVisibleNavItems(role);
  const allowedTabIds = visibleTabs.map((t) => t.id);

  const activeIdx = Math.max(
    0,
    visibleTabs.findIndex((t) => t.id === activeTab),
  );

  return (
    <nav
      aria-label="Mobile server navigation"
      data-swipe-ignore="true"
      className="min-[841px]:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#111614]/95 backdrop-blur-md border-t border-[#e2e5df] dark:border-[#232c28] px-1.5 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(0,0,0,0.12)]"
    >
      <div
        onTouchStart={(e) => {
          if (e.touches.length !== 1) return;
          swipeStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
          swipedRef.current = false;
        }}
        onTouchMove={(e) => {
          if (!swipeStartRef.current || swipedRef.current || e.touches.length !== 1) return;
          const dx = e.touches[0].clientX - swipeStartRef.current.x;
          const dy = e.touches[0].clientY - swipeStartRef.current.y;
          if (Math.abs(dx) >= 30 && Math.abs(dx) > Math.abs(dy) * 1.1) {
            swipedRef.current = true;
            const next = getAdjacentTab(activeTab, dx < 0 ? 'next' : 'prev', allowedTabIds);
            if (next) onSelectTab(next);
          }
        }}
        onTouchEnd={() => {
          swipeStartRef.current = null;
          swipedRef.current = false;
        }}
        onTouchCancel={() => {
          swipeStartRef.current = null;
          swipedRef.current = false;
        }}
        style={{ gridTemplateColumns: `repeat(${visibleTabs.length}, minmax(0, 1fr))` }}
        className="relative grid items-center h-[64px] touch-pan-y select-none"
      >
        {/* Sliding Spring Top Glow Bar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 transition-transform duration-300 mc-spring-snappy flex justify-center"
          style={{
            width: `${100 / visibleTabs.length}%`,
            transform: `translate3d(${activeIdx * 100}%, 0, 0)`,
          }}
        >
          <span
            key={activeIdx}
            className="mc-anim-pop h-[3px] w-10 rounded-full bg-teal-700 dark:bg-teal-400 shadow-[0_1px_10px_rgba(20,184,166,0.65)]"
          />
        </div>

        {visibleTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative min-h-[56px] flex flex-col items-center justify-center gap-1 rounded-2xl px-0.5 transition-all duration-200 mc-spring-transition active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                active
                  ? 'text-teal-700 dark:text-teal-400 font-bold'
                  : 'text-[#525c57] dark:text-[#94a39c] font-semibold hover:text-[#141816] dark:hover:text-white'
              }`}
            >
              <span
                className={`flex items-center justify-center rounded-xl px-3 py-1.5 transition-all duration-200 mc-spring-transition ${
                  active
                    ? 'bg-teal-700/12 dark:bg-teal-400/18 -translate-y-[1px]'
                    : 'bg-transparent'
                }`}
              >
                <Icon
                  className={`h-[21px] w-[21px] shrink-0 transition-transform duration-200 mc-spring-transition ${
                    active ? 'scale-110' : 'scale-100'
                  }`}
                />
              </span>
              <span className="text-[11px] leading-tight tracking-tight truncate max-w-full">
                {tab.shortLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

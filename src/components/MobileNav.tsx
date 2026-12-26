import React, { useRef } from 'react';
import {
  LayoutGrid,
  Map as MapIcon,
  MessageCircle,
  Terminal,
  Users,
} from 'lucide-react';
import type { TabId } from '../types/server';
import { getVisibleNavItems } from '../utils/navConfig';
import { getAdjacentTab } from '../utils/swipeGestures';

interface MobileNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  role?: 'admin' | 'viewer';
  unreadChatCount?: number;
  onOpenChat: () => void;
  onOpenMore: () => void;
  chatOpen?: boolean;
  moreOpen?: boolean;
}

const SECONDARY_TABS: readonly TabId[] = ['health', 'server', 'backups', 'home'];

export const MobileNav: React.FC<MobileNavProps> = ({
  activeTab,
  onSelectTab,
  role,
  unreadChatCount = 0,
  onOpenChat,
  onOpenMore,
  chatOpen = false,
  moreOpen = false,
}) => {
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipedRef = useRef(false);

  const visibleTabs = getVisibleNavItems(role);
  const allowedTabIds = visibleTabs.map((t) => t.id);
  const isMoreActive = moreOpen || SECONDARY_TABS.includes(activeTab);

  const tabButton = (id: TabId, label: string, Icon: React.ComponentType<{ className?: string }>) => {
    const active = !chatOpen && !moreOpen && activeTab === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => onSelectTab(id)}
        aria-current={active ? 'page' : undefined}
        className={`relative min-h-[52px] flex flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
          active
            ? 'text-teal-700 dark:text-teal-400 font-bold'
            : 'text-[#525c57] dark:text-[#94a39c] font-semibold'
        }`}
      >
        <span
          className={`flex items-center justify-center rounded-xl px-3 py-1 transition-colors ${
            active ? 'bg-teal-700/12 dark:bg-teal-400/18' : 'bg-transparent'
          }`}
        >
          <Icon
            key={active ? `${id}-on` : `${id}-off`}
            className={`h-[20px] w-[20px] shrink-0 ${active ? 'mc-nav-bounce' : ''}`}
          />
        </span>
        <span className="text-[10.5px] leading-tight tracking-tight truncate max-w-full">
          {label}
        </span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Mobile server navigation"
      data-swipe-ignore="true"
      className="min-[841px]:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0f1513]/95 backdrop-blur-lg border-t border-[#e2e5df] dark:border-[#212d29] px-1.5 pt-1 pb-[max(0.3rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.12)] dark:shadow-[0_-10px_28px_rgba(0,0,0,0.45)]"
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
          if (Math.abs(dx) >= 34 && Math.abs(dx) > Math.abs(dy) * 1.15) {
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
        className="relative grid grid-cols-5 items-center h-[54px] touch-pan-y select-none"
      >
        {tabButton('console', 'Console', Terminal)}
        {tabButton('map', 'Map', MapIcon)}

        {/* Center Instant Server Chat Button with Live Unread Badge */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onOpenChat}
            aria-label={
              unreadChatCount > 0
                ? `Open server chat (${unreadChatCount} unread messages)`
                : 'Open server chat'
            }
            aria-expanded={chatOpen}
            className="relative -mt-4 h-[52px] w-[52px] rounded-2xl bg-gradient-to-br from-sky-500 via-teal-500 to-emerald-600 text-white shadow-[0_8px_22px_-4px_rgba(14,165,233,0.55)] dark:shadow-[0_8px_24px_-4px_rgba(20,184,166,0.55)] ring-4 ring-white dark:ring-[#0f1513] flex items-center justify-center active:scale-90 transition-transform"
          >
            {unreadChatCount > 0 && !chatOpen && (
              <span
                aria-hidden="true"
                className="mc-fab-halo pointer-events-none absolute inset-0 rounded-2xl bg-sky-400"
              />
            )}
            <MessageCircle className="relative h-[22px] w-[22px]" />
            {unreadChatCount > 0 && !chatOpen && (
              <span
                key={unreadChatCount}
                data-testid="mobile-chat-unread-badge"
                className="mc-badge-pop absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold font-mono leading-none flex items-center justify-center border-2 border-white dark:border-[#0f1513] shadow-sm"
              >
                {unreadChatCount > 99 ? '99+' : unreadChatCount}
              </span>
            )}
          </button>
        </div>

        {tabButton('players', 'Players', Users)}

        <button
          type="button"
          onClick={onOpenMore}
          aria-label="Open all panels and server controls"
          aria-expanded={moreOpen}
          className={`relative min-h-[52px] flex flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
            isMoreActive
              ? 'text-teal-700 dark:text-teal-400 font-bold'
              : 'text-[#525c57] dark:text-[#94a39c] font-semibold'
          }`}
        >
          <span
            className={`relative flex items-center justify-center rounded-xl px-3 py-1 transition-colors ${
              isMoreActive ? 'bg-teal-700/12 dark:bg-teal-400/18' : 'bg-transparent'
            }`}
          >
            <LayoutGrid
              key={isMoreActive ? 'more-on' : 'more-off'}
              className={`h-[20px] w-[20px] shrink-0 ${isMoreActive ? 'mc-nav-bounce' : ''}`}
            />
            {SECONDARY_TABS.includes(activeTab) && !moreOpen && (
              <span className="absolute -top-0.5 right-1 h-2 w-2 rounded-full bg-teal-500 border border-white dark:border-[#0f1513]" />
            )}
          </span>
          <span className="text-[10.5px] leading-tight tracking-tight truncate max-w-full">
            More
          </span>
        </button>
      </div>
    </nav>
  );
};

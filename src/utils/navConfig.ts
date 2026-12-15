import type React from 'react';
import {
  Activity,
  ArchiveRestore,
  Bell,
  Boxes,
  CalendarClock,
  Gamepad2,
  History,
  Map as MapIcon,
  MemoryStick,
  Network,
  Terminal,
  Users,
} from 'lucide-react';
import type { TabId } from '../types/server';

export interface NavItemMeta {
  id: TabId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItemMeta[];
}

export const NAV_GROUPS: readonly NavGroup[] = [
  {
    label: 'Monitor',
    items: [
      { id: 'console', label: 'Console', shortLabel: 'Console', icon: Terminal },
      { id: 'health', label: 'Health', shortLabel: 'Health', icon: Activity },
      { id: 'map', label: 'World Map', shortLabel: 'Map', icon: MapIcon },
    ],
  },
  {
    label: 'Players',
    items: [
      { id: 'players', label: 'Players', shortLabel: 'Players', icon: Users },
      { id: 'audit', label: 'Grief Audit', shortLabel: 'Audit', icon: History, adminOnly: true },
    ],
  },
  {
    label: 'Platform',
    items: [
      { id: 'mods', label: 'Mods', shortLabel: 'Mods', icon: Boxes },
      { id: 'network', label: 'Network & Share', shortLabel: 'Network', icon: Network },
    ],
  },
  {
    label: 'Configure',
    items: [
      { id: 'world', label: 'Gameplay & Rules', shortLabel: 'Gameplay', icon: Gamepad2, adminOnly: true },
      { id: 'runtime', label: 'JVM & Idle', shortLabel: 'JVM', icon: MemoryStick, adminOnly: true },
      { id: 'schedules', label: 'Automation', shortLabel: 'Schedules', icon: CalendarClock, adminOnly: true },
      { id: 'discord', label: 'Discord Alerts', shortLabel: 'Discord', icon: Bell, adminOnly: true },
      { id: 'backups', label: 'Backups', shortLabel: 'Backups', icon: ArchiveRestore, adminOnly: true },
    ],
  },
];

export const ALL_NAV_ITEMS: readonly NavItemMeta[] = NAV_GROUPS.flatMap((g) => g.items);

export const MOBILE_BAR_TABS: readonly NavItemMeta[] = [
  ALL_NAV_ITEMS.find((i) => i.id === 'console')!,
  ALL_NAV_ITEMS.find((i) => i.id === 'health')!,
  ALL_NAV_ITEMS.find((i) => i.id === 'map')!,
  ALL_NAV_ITEMS.find((i) => i.id === 'players')!,
  ALL_NAV_ITEMS.find((i) => i.id === 'backups')!,
];

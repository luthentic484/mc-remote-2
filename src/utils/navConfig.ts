import type React from 'react';
import {
  Activity,
  ArchiveRestore,
  Map as MapIcon,
  SlidersHorizontal,
  Terminal,
  Users,
} from 'lucide-react';
import type { TabId } from '../types/server';

export interface NavItemMeta {
  id: TabId;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

export const NAV_ITEMS: readonly NavItemMeta[] = [
  {
    id: 'console',
    label: 'Console',
    shortLabel: 'Console',
    subtitle: 'Logs & Chat',
    icon: Terminal,
  },
  {
    id: 'health',
    label: 'Health',
    shortLabel: 'Health',
    subtitle: 'TPS & Spark',
    icon: Activity,
  },
  {
    id: 'map',
    label: 'World Map',
    shortLabel: 'Map',
    subtitle: '3D World View',
    icon: MapIcon,
  },
  {
    id: 'players',
    label: 'Players',
    shortLabel: 'Players',
    subtitle: 'Roster & Audit',
    icon: Users,
  },
  {
    id: 'server',
    label: 'Server',
    shortLabel: 'Server',
    subtitle: 'Mods & Rules',
    icon: SlidersHorizontal,
  },
  {
    id: 'backups',
    label: 'Backups',
    shortLabel: 'Backups',
    subtitle: 'Snapshots',
    icon: ArchiveRestore,
    adminOnly: true,
  },
];

export const ALL_NAV_ITEMS: readonly NavItemMeta[] = NAV_ITEMS;
export const MOBILE_BAR_TABS: readonly NavItemMeta[] = NAV_ITEMS;

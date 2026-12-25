import type { ElementType } from 'react';
import {
  BookshelfIcon,
  ImportExportIcon,
  InfoOutlinedIcon,
  NotificationsOutlinedIcon,
  PaletteIcon,
  PersonIcon,
  PersonOutlinedIcon,
  SyncIcon,
  VisibilityIcon,
} from '@/lib/icons';

// The settings in two levels: areas, and inside them pages with one topic each. An area without pages is a
// page itself. The ids are the ?page= values; labels: "settings.page.<id>", explanations: "settings.hint.<id>".
export const SETTINGS_AREAS = [
  { id: 'account', icon: PersonIcon, pages: [] },
  { id: 'privacy', icon: VisibilityIcon, pages: [] },
  { id: 'design', icon: PaletteIcon, pages: [] },
  { id: 'profile', icon: PersonOutlinedIcon, pages: [] },
  { id: 'library', icon: BookshelfIcon, pages: ['library-view', 'library-media', 'library-cards', 'library-check', 'library-history'] },
  { id: 'notifications', icon: NotificationsOutlinedIcon, pages: [] },
  { id: 'steam', icon: SyncIcon, pages: ['steam-connection', 'steam-sync', 'steam-ignored'] },
  { id: 'data', icon: ImportExportIcon, pages: [] },
  { id: 'about', icon: InfoOutlinedIcon, pages: [] },
] as const satisfies { id: string; icon: ElementType; pages: string[] }[];

export type SettingsArea = (typeof SETTINGS_AREAS)[number];
export type SettingsPageId = SettingsArea['id'] | SettingsArea['pages'][number];

// Pages whose choices all stay on this device; everything else belongs to the account.
export const DEVICE_PAGES: readonly SettingsPageId[] = ['library-cards'];

const areaPages = (area: SettingsArea): readonly SettingsPageId[] => area.pages;

export function areaOf(id: SettingsPageId): SettingsArea {
  return SETTINGS_AREAS.find((area) => area.id === id || areaPages(area).includes(id)) ?? SETTINGS_AREAS[0];
}

// The page an area opens with where the area itself has nothing to show (desktop).
export function firstPageOf(area: SettingsArea): SettingsPageId {
  return areaPages(area)[0] ?? area.id;
}

// The page for a ?page= value.
export function parseSettingsPage(value: string | null): SettingsPageId | null {
  const all = SETTINGS_AREAS.flatMap((area): readonly SettingsPageId[] => [area.id, ...area.pages]);
  return all.find((page) => page === value) ?? null;
}

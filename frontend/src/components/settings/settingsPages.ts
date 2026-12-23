import type { ElementType } from 'react';
import { BookshelfIcon, InfoOutlinedIcon, NotificationsOutlinedIcon, PaletteIcon, PersonIcon, PersonOutlinedIcon, SyncIcon } from '@/lib/icons';

// The settings in two levels: areas, and inside them pages with one topic each. An area without pages is a
// page itself. The ids are the ?page= values; labels: "settings.page.<id>", explanations: "settings.hint.<id>".
export const SETTINGS_AREAS = [
  { id: 'account', icon: PersonIcon, pages: [] },
  { id: 'design', icon: PaletteIcon, pages: [] },
  { id: 'profile', icon: PersonOutlinedIcon, pages: [] },
  { id: 'library', icon: BookshelfIcon, pages: ['library-view', 'library-cards', 'library-check'] },
  { id: 'notifications', icon: NotificationsOutlinedIcon, pages: [] },
  { id: 'steam', icon: SyncIcon, pages: ['steam-connection', 'steam-sync', 'steam-ignored'] },
  { id: 'about', icon: InfoOutlinedIcon, pages: [] },
] as const satisfies { id: string; icon: ElementType; pages: string[] }[];

export type SettingsArea = (typeof SETTINGS_AREAS)[number];
export type SettingsPageId = SettingsArea['id'] | SettingsArea['pages'][number];

const areaPages = (area: SettingsArea): readonly SettingsPageId[] => area.pages;

export function areaOf(id: SettingsPageId): SettingsArea {
  return SETTINGS_AREAS.find((area) => area.id === id || areaPages(area).includes(id)) ?? SETTINGS_AREAS[0];
}

// The page an area opens with where the area itself has nothing to show (desktop).
export function firstPageOf(area: SettingsArea): SettingsPageId {
  return areaPages(area)[0] ?? area.id;
}

export function isSettingsPageId(value: string | null): value is SettingsPageId {
  return SETTINGS_AREAS.some((area) => area.id === value || (area.pages as readonly string[]).includes(value ?? ''));
}

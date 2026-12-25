import type { ElementType } from 'react';
import {
  BadgeOutlinedIcon,
  FactCheckOutlinedIcon,
  GridViewOutlinedIcon,
  HistoryOutlinedIcon,
  ImportExportIcon,
  InfoOutlinedIcon,
  MovieOutlinedIcon,
  NotificationsOutlinedIcon,
  PaletteOutlinedIcon,
  PersonOutlinedIcon,
  StarBorderIcon,
  StyleOutlinedIcon,
  SyncIcon,
  VisibilityOutlinedIcon,
} from '@/lib/icons';

// All settings pages in one list, in groups with a line between them. The ids are the ?page= values;
// labels: "settings.page.<id>", explanations: "settings.hint.<id>".
export const SETTINGS_GROUPS = [
  [
    { id: 'account', icon: PersonOutlinedIcon },
    { id: 'privacy', icon: VisibilityOutlinedIcon },
    { id: 'notifications', icon: NotificationsOutlinedIcon },
    { id: 'data', icon: ImportExportIcon },
  ],
  [
    { id: 'design', icon: PaletteOutlinedIcon },
    { id: 'profile', icon: BadgeOutlinedIcon },
  ],
  [
    { id: 'library-view', icon: GridViewOutlinedIcon },
    { id: 'library-media', icon: MovieOutlinedIcon },
    { id: 'library-rating', icon: StarBorderIcon },
    { id: 'library-cards', icon: StyleOutlinedIcon },
    { id: 'library-check', icon: FactCheckOutlinedIcon },
    { id: 'library-history', icon: HistoryOutlinedIcon },
  ],
  [
    { id: 'steam', icon: SyncIcon },
    { id: 'about', icon: InfoOutlinedIcon },
  ],
] as const satisfies { id: string; icon: ElementType }[][];

export type SettingsPageId = (typeof SETTINGS_GROUPS)[number][number]['id'];

// Pages whose choices all stay on this device; everything else belongs to the account.
export const DEVICE_PAGES: readonly SettingsPageId[] = ['library-cards'];

// Addresses from before the pages were one list; bookmarks and the browser history still have them.
const OLD_IDS: Record<string, SettingsPageId> = {
  library: 'library-view',
  'steam-connection': 'steam',
  'steam-sync': 'steam',
  'steam-ignored': 'steam',
};

// The page for a ?page= value.
export function parseSettingsPage(value: string | null): SettingsPageId | null {
  if (!value) return null;
  const pages = SETTINGS_GROUPS.flatMap((group): SettingsPageId[] => group.map(({ id }) => id));
  return pages.find((page) => page === value) ?? OLD_IDS[value] ?? null;
}

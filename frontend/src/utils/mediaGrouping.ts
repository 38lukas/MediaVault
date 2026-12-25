import type { TFunction } from '@/i18n';
import { ratingWord } from '@/i18n/labels';
import { RARITIES, rarityOf } from '@/lib/rarity';
import type { MediaItem, TypeFilter } from '@/types/media';
import { unifiedStatusLabel } from '@/types/media';
import { dateValue, maxDateValue } from '@/utils/date';
import { toStars } from '@/utils/rating';

export const NO_FINISH_KEY = 'none';
export const NO_RATING_KEY = 'none';
export const NO_LAST_PLAYED_KEY = 'none';
export const HAS_LAST_PLAYED_KEY = 'dated';

export interface LibrarySection {
  key: string;
  label: string;
  items: MediaItem[];
  rating?: number | null;
}

// Group already-sorted items into consecutive sections for dividers
export function groupConsecutive(
  items: MediaItem[],
  keyOf: (item: MediaItem) => string,
  labelOf: (key: string) => string = (key) => key,
  ratingOf?: (item: MediaItem) => number | null | undefined
): LibrarySection[] {
  const sections: LibrarySection[] = [];

  for (const item of items) {
    const key = keyOf(item);
    const last = sections.at(-1);
    if (last?.key === key) last.items.push(item);
    else {
      sections.push({
        key,
        label: labelOf(key),
        items: [item],
        rating: ratingOf?.(item),
      });
    }
  }

  return sections;
}

// Build a YYYY-MM group key from finished_at
export function finishedMonthKey(item: MediaItem): string {
  const time = dateValue(item.finished_at);
  if (time === null) return NO_FINISH_KEY;
  const date = new Date(time);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

// Build a YYYY group key from finished_at
export function finishedYearKey(item: MediaItem): string {
  const time = dateValue(item.finished_at);
  return time === null ? NO_FINISH_KEY : String(new Date(time).getUTCFullYear());
}

// Format a finished-year group key for UI display
export function formatFinishedYearLabel(key: string, t: TFunction): string {
  return key === NO_FINISH_KEY ? t('common.noDate') : key;
}

// Format a finished-month group key for UI display
export function formatFinishedMonthLabel(key: string, t: TFunction, locale: string): string {
  if (key === NO_FINISH_KEY) return t('common.noDate');
  const [year, month] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

// Section key so equivalent statuses share one divider (All view uses unified labels)
export function statusSectionKey(item: MediaItem, typeFilter: TypeFilter = 'All'): string {
  if (typeFilter !== 'All') return item.status;
  return unifiedStatusLabel(item.status);
}

// Build a rating section key from the DB rating (1–10)
export function ratingSectionKey(item: MediaItem): string {
  if (item.rating == null) return NO_RATING_KEY;
  return String(item.rating);
}

// Build a section key from the rarity of the rating
export function raritySectionKey(item: MediaItem): string {
  return item.rating == null ? NO_RATING_KEY : rarityOf(item.rating);
}

// Format a rating group key for UI display
export function formatRatingLabel(key: string, t: TFunction): string {
  if (key === NO_RATING_KEY) return t('rating.unrated');
  const rarity = RARITIES.find((id) => id === key);
  if (rarity) return t(`rating.rarity.${rarity}`);
  const stars = toStars(Number(key));
  if (stars == null) return t('rating.unrated');
  return ratingWord(t, stars) ?? `${stars}`;
}

// True when the entry has at least one journal day
export function hasLastPlayedDate(item: MediaItem): boolean {
  return maxDateValue(...(item.played_dates ?? [])) !== null;
}

// Section key for Last Played sort: dated vs no journal days
export function lastPlayedSectionKey(item: MediaItem): string {
  return hasLastPlayedDate(item) ? HAS_LAST_PLAYED_KEY : NO_LAST_PLAYED_KEY;
}

// Format a Last Played section key; dated group has no divider label
export function formatLastPlayedLabel(key: string, t: TFunction): string {
  return key === NO_LAST_PLAYED_KEY ? t('common.noDate') : '';
}

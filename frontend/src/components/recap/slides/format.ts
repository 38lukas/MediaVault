import { isTranslationKey, type TFunction, type TranslationKey } from '@/i18n';
import { type MediaItem, type TypeFilter } from '@/types/media';
import type { FinishedCounts } from '@/types/profile';

// Media types in display order, with the FinishedCounts key, media type (for labels), verb and filter icon.
export const TYPE_ROWS: {
  key: keyof Omit<FinishedCounts, 'total'>;
  mediaType: string;
  verb: TranslationKey;
  icon: TypeFilter;
}[] = [
  { key: 'game', mediaType: 'Game', verb: 'recap.verb.played', icon: 'Game/DLC' },
  { key: 'dlc', mediaType: 'DLC', verb: 'recap.verb.played', icon: 'Game/DLC' },
  { key: 'movie', mediaType: 'Movie', verb: 'recap.verb.watched', icon: 'Movie' },
  { key: 'series', mediaType: 'Series', verb: 'recap.verb.watched', icon: 'Series' },
  { key: 'anime', mediaType: 'Anime', verb: 'recap.verb.watched', icon: 'Anime' },
  { key: 'book', mediaType: 'Book', verb: 'recap.verb.read', icon: 'Book' },
];

// "March 4" / "4. März" for a YYYY-MM-DD day; UTC so the day never shifts with the browser's time zone.
export function formatDay(value: string, locale: string): string {
  return new Date(`${value.slice(0, 10)}T00:00:00Z`).toLocaleDateString(locale, {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

// Month name for 1-12.
export function monthName(month: number, locale: string, format: 'long' | 'short' = 'long'): string {
  return new Date(Date.UTC(2000, month - 1, 1)).toLocaleDateString(locale, {
    month: format,
    timeZone: 'UTC',
  });
}

// Weekday name for 0-6, Monday first (1 January 2024 was a Monday).
export function weekdayName(index: number, locale: string, format: 'long' | 'short' = 'long'): string {
  return new Date(Date.UTC(2024, 0, 1 + index)).toLocaleDateString(locale, {
    weekday: format,
    timeZone: 'UTC',
  });
}

export function oneDecimal(value: number, locale: string): string {
  return value.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function formatHours(minutes: number, locale: string): string {
  const hours = minutes / 60;
  return hours >= 10 ? Math.round(hours).toLocaleString(locale) : oneDecimal(hours, locale);
}

// "played" / "watched" / "read" for an entry's media type.
export function verbFor(t: TFunction, entry: MediaItem): string {
  const row = TYPE_ROWS.find(({ key }) => key === entry.media_type.toLowerCase());
  return t(row?.verb ?? 'recap.verb.logged');
}

// Translated label of a backend recap group ("Studios"); unknown labels are shown as sent.
export function groupLabel(t: TFunction, label: string): string {
  const key = `recap.group.${label}`;
  return isTranslationKey(key) ? t(key) : label;
}


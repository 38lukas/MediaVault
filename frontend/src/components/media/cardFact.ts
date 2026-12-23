import type { TFunction } from '@/i18n';
import { isGameType, unifiedStatusLabel, type MediaItem } from '@/types/media';
import { dateValue } from '@/utils/date';

function progressFact(item: MediaItem, t: TFunction, locale: string): string | null {
  if (isGameType(item.media_type)) {
    const minutes = item.playtime ?? 0;
    if (minutes <= 0) return null;
    if (minutes < 60) return t('card.minutes', { count: minutes });
    const hours = Math.floor(minutes / 60);
    return t('card.hours', { count: hours === 1 ? 1 : hours.toLocaleString(locale) });
  }
  if (item.media_type !== 'Series' && item.media_type !== 'Anime') return null;
  const total = item.number_of_episodes ?? null;
  const journal = Object.values(item.watched_episodes ?? {}).reduce((sum, n) => sum + n, 0);
  // Same rule as the modal: journal plus manual correction, kept between 0 and the episode count.
  const watched = Math.min(total ?? Infinity, Math.max(0, journal + (item.episodes_adjustment ?? 0)));
  if (watched === 0) return null;
  return total === null ? t('card.episodes', { count: watched }) : `${watched} / ${total}`;
}

// The one fact shown next to the status on a card; null when the entry has no data for it.
export function cardFact(item: MediaItem, t: TFunction, locale: string): string | null {
  switch (unifiedStatusLabel(item.status)) {
    case 'Finished': {
      const time = dateValue(item.finished_at);
      return time === null
        ? null
        : new Date(time).toLocaleDateString(locale, { month: 'short', year: 'numeric', timeZone: 'UTC' });
    }
    case 'Queue':
    case 'Wishlist': {
      // Book dates are free text such as "September 21, 1937".
      const date = item.release_date ?? item.first_publish_date;
      return date?.match(/\d{4}/)?.[0] ?? null;
    }
    default:
      return progressFact(item, t, locale);
  }
}

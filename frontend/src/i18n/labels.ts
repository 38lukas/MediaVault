import { isTranslationKey, type TFunction } from '@/i18n';
import { isGameType, type SortField, type TypeFilter } from '@/types/media';
import type { Achievement } from '@/types/profile';

// Translated label for a stored status (or unified status label); unknown values pass through.
export function statusLabel(t: TFunction, status: string): string {
  const key = `status.${status}`;
  return isTranslationKey(key) ? t(key) : status;
}

// Translated singular media type ("Game" -> "Spiel"); unknown values pass through.
export function mediaTypeLabel(t: TFunction, mediaType: string): string {
  const key = `mediaType.${mediaType}`;
  return isTranslationKey(key) ? t(key) : mediaType;
}

// Translated plural media type ("Game" -> "Spiele"); unknown values pass through.
export function mediaPluralLabel(t: TFunction, mediaType: string): string {
  const key = `mediaPlural.${mediaType}`;
  return isTranslationKey(key) ? t(key) : mediaType;
}

// Translated library type filter chip label
export function typeFilterLabel(t: TFunction, filter: TypeFilter): string {
  return t(`typeFilter.${filter}`);
}

// Translated sort field name
export function sortFieldLabel(t: TFunction, field: SortField): string {
  return t(`sort.${field}`);
}

// Media type behind an achievement id prefix ("game_log_10" -> "Game").
const ACHIEVEMENT_MEDIA_TYPES: Record<string, string> = {
  game: 'Game',
  movie: 'Movie',
  series: 'Series',
  anime: 'Anime',
  book: 'Book',
};

// Translated title/description of a log achievement; unknown ids keep the server text.
export function achievementText(
  t: TFunction,
  achievement: Achievement,
): { title: string; description: string; rarity: string } {
  const titleKey = `achievement.${achievement.id}`;
  const rarityKey = `rarity.${achievement.rarity}`;
  const match = achievement.id.match(/^([a-z]+)_log_(\d+)$/);
  const mediaType = match ? ACHIEVEMENT_MEDIA_TYPES[match[1]] : undefined;
  return {
    title: isTranslationKey(titleKey) ? t(titleKey) : achievement.title,
    description:
      match && mediaType
        ? t('achievements.logDescription', {
            count: match[2],
            noun: mediaPluralLabel(t, mediaType),
          })
        : achievement.description,
    rarity: isTranslationKey(rarityKey) ? t(rarityKey) : achievement.rarity,
  };
}

// Journal words for a media type: a logged day, a replay day, and the start / finish markers.
export function logWords(
  t: TFunction,
  mediaType: string,
): { log: string; rewatch: string; started: string; finished: string } {
  const started = t('activity.started');
  const finished = t('activity.finished');
  if (isGameType(mediaType)) {
    return { log: t('activity.played'), rewatch: t('activity.replayed'), started, finished };
  }
  if (mediaType === 'Book') {
    return { log: t('activity.read'), rewatch: t('activity.reread'), started, finished };
  }
  return { log: t('activity.watched'), rewatch: t('activity.rewatched'), started, finished };
}

// Short weekday names, Monday first.
export function weekdayNames(t: TFunction): string[] {
  return t('calendar.weekdays').split(',');
}

// Full month names (January first) in the given locale.
export function monthNames(locale: string): string[] {
  return Array.from({ length: 12 }, (_, month) =>
    new Date(2000, month, 1).toLocaleString(locale, { month: 'long' }),
  );
}

// Word for a star rating (0.5-5), e.g. "Peak"; null for values without one.
export function ratingWord(t: TFunction, stars: number): string | null {
  const key = `rating.${stars}`;
  return isTranslationKey(key) ? t(key) : null;
}

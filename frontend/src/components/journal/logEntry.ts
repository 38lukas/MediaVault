import {
  STATUSES_BY_TYPE,
  isGameType,
  isMediaType,
  matchesStatusFilters,
  type MediaEntryPayload,
  type MediaItem,
} from '@/types/media';
import { playtimeAfterLog, sumMinutes } from '@/utils/playtime';
import { dateKeyOf } from './dayLogs';

// Minutes (games, DLC) or episodes (series, anime) stored for one journal day.
export function dayAmount(item: MediaItem, key: string): number | undefined {
  return (isGameType(item.media_type) ? item.played_minutes : item.watched_episodes)?.[key];
}

export function isLogged(item: MediaItem, key: string): boolean {
  return (item.played_dates ?? []).some((date) => dateKeyOf(date) === key);
}

// PUT replaces the whole entry, so every field the server doesn't set itself goes back unchanged.
function toPayload(item: MediaItem): MediaEntryPayload {
  const payload: Partial<MediaItem> = { ...item };
  delete payload.id;
  delete payload.username;
  delete payload.created_at;
  delete payload.updated_at;
  return payload as MediaEntryPayload;
}

// Logging a planned title (wishlist, backlog, watchlist) starts it: the first status of a type is its active one.
export function statusAfterLog(item: MediaItem): string {
  return isMediaType(item.media_type) && matchesStatusFilters(item.status, ['Queue', 'Wishlist'])
    ? STATUSES_BY_TYPE[item.media_type][0]
    : item.status;
}

export function withDay(item: MediaItem, key: string, amount: number): MediaEntryPayload {
  const payload = toPayload(item);
  payload.played_dates = [...(item.played_dates ?? []), key].sort();
  payload.status = statusAfterLog(item);
  if (amount > 0) {
    const field = isGameType(item.media_type) ? 'played_minutes' : 'watched_episodes';
    payload[field] = { ...item[field], [key]: amount };
    // Steam already counts the playtime of synced games.
    if (field === 'played_minutes' && !item.playtime_synced) {
      payload.playtime = playtimeAfterLog(item.playtime, sumMinutes(item.played_minutes), sumMinutes(payload.played_minutes));
    }
  }
  return payload;
}

// Undoes withDay. item: the entry as it is now; saved: as withDay left it; before: as it was until then.
export function withoutDay(item: MediaItem, saved: MediaItem, before: MediaItem, key: string): MediaEntryPayload {
  const payload = toPayload(item);
  payload.played_dates = (item.played_dates ?? []).filter((date) => dateKeyOf(date) !== key);
  for (const field of ['played_minutes', 'watched_episodes'] as const) {
    const days = { ...item[field] };
    delete days[key];
    payload[field] = Object.keys(days).length > 0 ? days : null;
  }
  // Steam may have taken over the playtime since.
  if (isGameType(item.media_type) && !before.playtime_synced && !item.playtime_synced) {
    payload.playtime =
      item.playtime === saved.playtime
        ? (before.playtime ?? null)
        : playtimeAfterLog(item.playtime, sumMinutes(item.played_minutes), sumMinutes(payload.played_minutes));
  }
  if (item.status === saved.status) payload.status = before.status;
  return payload;
}

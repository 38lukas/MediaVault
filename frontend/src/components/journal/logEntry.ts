import { isGameType, type MediaEntryPayload, type MediaItem } from '@/types/media';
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

export function withDay(item: MediaItem, key: string, amount: number): MediaEntryPayload {
  const payload = toPayload(item);
  payload.played_dates = [...(item.played_dates ?? []), key].sort();
  if (amount > 0) {
    const field = isGameType(item.media_type) ? 'played_minutes' : 'watched_episodes';
    payload[field] = { ...item[field], [key]: amount };
  }
  return payload;
}

export function withoutDay(item: MediaItem, key: string): MediaEntryPayload {
  const payload = toPayload(item);
  payload.played_dates = (item.played_dates ?? []).filter((date) => dateKeyOf(date) !== key);
  for (const field of ['played_minutes', 'watched_episodes'] as const) {
    const days = { ...item[field] };
    delete days[key];
    payload[field] = Object.keys(days).length > 0 ? days : null;
  }
  return payload;
}

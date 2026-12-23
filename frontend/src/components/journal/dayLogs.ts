import { palette } from '@/lib/palette';
import { type TFunction } from '@/i18n';
import { countsAsFinished, isGameType, mediaDisplayTitle, type MediaItem } from '@/types/media';

export type DayLog = {
  item: MediaItem;
  title: string;
  rewatch: boolean;
  started: boolean;
  finished: boolean;
};

export const markerSx = {
  width: 14,
  height: 14,
  borderRadius: '50%',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  fontSize: '0.55rem',
  fontWeight: 700,
  lineHeight: 1,
  backgroundColor: palette.primary,
  color: palette.primaryContrast,
} as const;

export function replayLabel(t: TFunction, mediaType: string): string {
  if (isGameType(mediaType)) return t('activity.replayed');
  return mediaType === 'Book' ? t('activity.reread') : t('activity.rewatched');
}

export function dateKeyOf(value: string): string {
  return value.slice(0, 10);
}

// Group every library journal day so one calendar cell can hold several entries.
export function logsByDate(items: MediaItem[]): Map<string, DayLog[]> {
  const byDate = new Map<string, DayLog[]>();
  for (const item of items) {
    const rewatch = new Set((item.rewatch_dates ?? []).map(dateKeyOf));
    const title = mediaDisplayTitle(item);
    for (const raw of item.played_dates ?? []) {
      const key = dateKeyOf(raw);
      const logs = byDate.get(key);
      const log: DayLog = {
        item,
        title,
        rewatch: rewatch.has(key),
        started: dateKeyOf(item.started_at ?? '') === key,
        finished: countsAsFinished(item.status) && dateKeyOf(item.finished_at ?? '') === key,
      };
      if (logs) logs.push(log);
      else byDate.set(key, [log]);
    }
  }
  for (const logs of byDate.values()) {
    logs.sort((a, b) => a.title.localeCompare(b.title));
  }
  return byDate;
}

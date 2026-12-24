import type { TFunction } from '@/i18n';

// "36 Std. 17 Min." / "36 h 17 min"; full hours and times below an hour show one part only.
export function formatDuration(t: TFunction, minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours && rest) return t('common.duration', { hours, minutes: rest });
  return hours ? t('common.durationHours', { hours }) : t('common.durationMinutes', { minutes: rest });
}

// "2:26 h" for places without room, like the days of a calendar.
export function formatDurationShort(minutes: number): string {
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')} h`;
}

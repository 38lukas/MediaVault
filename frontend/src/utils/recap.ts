import type { TFunction } from '@/i18n';

// A year's recap unlocks on 1 January of the next year (the backend enforces it, German time).

// The running year, whose recap is still locked.
export function runningYear(): number {
  return new Date().getFullYear();
}

// Newest year with a recap: last year.
export function latestRecapYear(): number {
  return runningYear() - 1;
}

// Year from ?year=, or last year when it is missing, not a sensible year, or not unlocked yet.
export function parseRecapYear(value: string | null): number {
  const year = Number(value);
  return Number.isInteger(year) && year >= 1900 && year < runningYear() ? year : latestRecapYear();
}

// "+40%" / "−12%" ("+40 %" in German) change from the previous value; null when there is nothing to compare with.
export function percentChange(t: TFunction, current: number, previous: number): string | null {
  if (previous <= 0) return null;
  const change = Math.round(((current - previous) / previous) * 100);
  const sign = change === 0 ? '±' : change > 0 ? '+' : '−';
  return t('common.percent', { value: `${sign}${Math.abs(change)}` });
}

// True when the user asked the OS for less motion (no count-ups, confetti or autoplay).
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

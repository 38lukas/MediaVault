import { useMemo } from 'react';
import { useLocale, useT, isTranslationKey, type TFunction } from '@/i18n';
import { mediaPluralLabel, monthNames, statusLabel } from '@/i18n/labels';
import type { StatNames, StatUnit } from '@/types/profile';
import { formatDisplayDate } from '@/utils/date';
import { useRatingFormat } from '@/lib/useRatingFormat';

// Text for a key the backend sent; undefined when there is none.
export function statText(t: TFunction, group: 'section' | 'figure' | 'table' | 'column' | 'gap' | 'info', key: string) {
  const full = `stats.${group}.${key}`;
  return isTranslationKey(full) ? t(full) : undefined;
}

export interface StatFormat {
  value: (value: number, unit: StatUnit) => string;
  name: (name: string, names: StatNames) => string;
  date: (value: string) => string;
}

// Numbers, dates and row names of the statistics page in the current language.
export function useStatFormat(): StatFormat {
  const t = useT();
  const locale = useLocale();
  const rating = useRatingFormat();
  return useMemo(() => {
    const number = (value: number, digits = 0, least = 0) =>
      value.toLocaleString(locale, { maximumFractionDigits: digits, minimumFractionDigits: least });
    const months = monthNames(locale);

    const value: StatFormat['value'] = (amount, unit) => {
      switch (unit) {
        case 'decimal':
          return number(amount, 1);
        case 'percent':
          return t('common.percent', { value: number(amount, 1) });
        case 'minutes':
          if (amount < 60) return t('stats.unit.minutes', { count: number(amount) });
          // Whole hours from 100 on, rounded like the hours on the profile.
          return t('profile.hours', { count: amount < 6000 ? number(amount / 60, 1) : number(Math.round(amount / 60)) });
        case 'days':
          return amount === 1 ? t('profile.days', { count: 1 }) : t('profile.days', { count: number(amount, 1) });
        case 'months':
          return t('stats.unit.months', { count: amount === 1 ? 1 : number(amount, 1) });
        case 'years':
          return t('stats.unit.years', { count: amount === 1 ? 1 : number(amount, 1) });
        case 'year':
          return String(Math.round(amount)); // No thousands separator.
        case 'stars':
          return rating.short(amount, { least: 1 });
        case 'stars_exact':
          return rating.short(amount, { least: 1, most: 2 });
        case 'cents':
          return (amount / 100).toLocaleString(locale, { style: 'currency', currency: 'EUR' });
        default:
          return number(amount);
      }
    };

    const name: StatFormat['name'] = (text, names) => {
      switch (names) {
        case 'type':
          return mediaPluralLabel(t, text);
        case 'status':
          return statusLabel(t, text);
        case 'decade':
          return t('stats.decade', { decade: text });
        case 'month':
          return months[Number(text) - 1] ?? text;
        case 'year_month':
          return new Date(`${text}-01T00:00:00Z`).toLocaleDateString(locale, {
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC',
          });
        case 'weekday':
          // 1 January 2024 was a Monday.
          return new Date(Date.UTC(2024, 0, 1 + Number(text))).toLocaleDateString(locale, {
            weekday: 'long',
            timeZone: 'UTC',
          });
        case 'rating':
          return rating.short(Number(text), { least: rating.display === 'stars' ? 1 : 0 });
        case 'gap':
          return statText(t, 'gap', text) ?? text;
        case 'rarity':
        case 'xp': {
          const key = names === 'rarity' ? `rarity.${text}` : `achievements.help.xpSource.${text}`;
          return isTranslationKey(key) ? t(key) : text;
        }
        default:
          return text;
      }
    };

    return { value, name, date: (day) => formatDisplayDate(day, locale) };
  }, [locale, rating, t]);
}

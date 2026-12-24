import { useMemo } from 'react';
import { useLocale, useT } from '@/i18n';
import { userEndpoints } from '@/redux/api/userEndpoints';
import { useAppSelector } from '@/redux/hooks';

const selectOwnSettings = userEndpoints.endpoints.getOwnSettings.select();

// True when the logged-in user wants ratings as 1 to 10 points instead of 5 stars. A plain selector, because
// every card asks for it; the settings themselves are loaded by MediaModal.
export function useRatingPoints(): boolean {
  return useAppSelector((state) => selectOwnSettings(state).data?.rating_display === 'points');
}

export interface RatingFormat {
  points: boolean;
  // Bare number for a stored rating (1-10, also an average): "4,5" stars or "9" points.
  number: (rating: number, digits?: { least?: number; most?: number }) => string;
  // With its unit: "4,5 ★" or "9/10".
  short: (rating: number, digits?: { least?: number; most?: number }) => string;
  // As words, for screen readers: "4,5 Sterne" or "9 von 10 Punkten".
  label: (rating: number) => string;
}

// Texts for ratings the way the user wants to see them.
export function useRatingFormat(): RatingFormat {
  const t = useT();
  const locale = useLocale();
  const points = useRatingPoints();
  return useMemo(() => {
    const number: RatingFormat['number'] = (rating, { least = 0, most = 1 } = {}) =>
      (points ? rating : rating / 2).toLocaleString(locale, {
        minimumFractionDigits: least,
        maximumFractionDigits: most,
      });
    return {
      points,
      number,
      short: (rating, digits) => (points ? `${number(rating, digits)}/10` : `${number(rating, digits)} ★`),
      label: (rating) =>
        points
          ? t('rating.points', { points: number(rating) })
          : t(rating === 2 ? 'rating.stars_one' : 'rating.stars', { stars: number(rating) }),
    };
  }, [locale, points, t]);
}

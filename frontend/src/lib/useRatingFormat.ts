import { useMemo } from 'react';
import { useLocale, useT } from '@/i18n';
import { userEndpoints } from '@/redux/api/userEndpoints';
import { useAppSelector } from '@/redux/hooks';
import type { RatingDisplay } from '@/types/media';
import { rarityOf } from './rarity';

const selectOwnSettings = userEndpoints.endpoints.getOwnSettings.select();
const selectShownSettings = userEndpoints.endpoints.getUserSettings.select();

// How ratings are shown: 5 stars, 1 to 10 points or a rarity. A friend's pages use the friend's choice.
// A plain selector, because every card asks for it; useAppPreload and MediaModal load the settings.
export function useRatingDisplay(): RatingDisplay {
  return useAppSelector((state) => {
    const settings = state.auth.viewingAs ? selectShownSettings(state) : selectOwnSettings(state);
    return settings.data?.rating_display ?? 'stars';
  });
}

// True while the user has their own ratings switched off. A friend's pages keep showing the friend's.
export function useOwnRatingsHidden(): boolean {
  return useAppSelector(
    (state) => !state.auth.viewingAs && selectOwnSettings(state).data?.show_own_ratings === false,
  );
}

export interface RatingFormat {
  display: RatingDisplay;
  // Bare number for a stored rating (1-10, also an average): "4,5" stars, "9" points or "Episch".
  number: (rating: number, digits?: { least?: number; most?: number }) => string;
  // With its unit: "4,5 ★", "9/10" or "Episch".
  short: (rating: number, digits?: { least?: number; most?: number }) => string;
  // As words, for screen readers: "4,5 Sterne", "9 von 10 Punkten" or "Episch".
  label: (rating: number) => string;
}

// Texts for ratings the way the user wants to see them, or in the given way.
export function useRatingFormat(as?: RatingDisplay): RatingFormat {
  const t = useT();
  const locale = useLocale();
  const own = useRatingDisplay();
  const display = as ?? own;
  return useMemo(() => {
    if (display === 'rarity') {
      const name = (rating: number) => t(`rating.rarity.${rarityOf(rating)}`);
      return { display, number: name, short: name, label: name };
    }
    const points = display === 'points';
    const number: RatingFormat['number'] = (rating, { least = 0, most = 1 } = {}) =>
      (points ? rating : rating / 2).toLocaleString(locale, {
        minimumFractionDigits: least,
        maximumFractionDigits: most,
      });
    return {
      display,
      number,
      short: (rating, digits) => (points ? `${number(rating, digits)}/10` : `${number(rating, digits)} ★`),
      label: (rating) =>
        points
          ? t('rating.points', { points: number(rating) })
          : t(rating === 2 ? 'rating.stars_one' : 'rating.stars', { stars: number(rating) }),
    };
  }, [display, locale, t]);
}

import { type ElementType } from 'react';
import { type TFunction } from '@/i18n';
import { QuestionMarkRoundedIcon } from '@/lib/icons';
import { type Achievement, type AchievementCategory } from '@/types/profile';
import { kindIcon, latestUnlock, showcaseScore, tierDescription, tierName, trackState } from '../catalog';

export type Filter = 'all' | 'unlocked' | 'progress' | 'locked';

export type Sort = 'category' | 'closest' | 'rarest' | 'recent';

export type CategoryId = AchievementCategory | 'all';

export const SECRET_CATEGORIES: AchievementCategory[] = ['secret', 'hidden'];

// Emblem shown next to each category in the navigation.
export const CATEGORY_ICON_KIND: Partial<Record<AchievementCategory, string>> = {
  collection: 'library_size',
  completion: 'finished_total',
  time: 'hours_total',
  dedication: 'streak',
  critic: 'ratings',
  explorer: 'genres',
  hidden: 'easter_egg',
  seasons: 'year_finished',
};

export function categoryIcon(category: CategoryId): ElementType {
  if (category === 'secret') return QuestionMarkRoundedIcon;
  if (category === 'all') return kindIcon('_overview');
  return kindIcon(CATEGORY_ICON_KIND[category] ?? '');
}

export function tierCounts(list: Achievement[]): { unlocked: number; total: number } {
  const tiers = list.flatMap((a) => a.tiers);
  return { unlocked: tiers.filter((tier) => tier.unlocked).length, total: tiers.length };
}

export function matchesFilter(achievement: Achievement, filter: Filter): boolean {
  const state = trackState(achievement);
  if (filter === 'unlocked') return state.currentIndex >= 0;
  if (filter === 'progress') return state.next !== null && achievement.value > 0;
  if (filter === 'locked') return state.currentIndex < 0 && achievement.value === 0;
  return true;
}

// Every searchable text of a track: tier names and goals (secrets only once revealed).
export function searchText(t: TFunction, locale: string, achievement: Achievement): string {
  if (!trackState(achievement).revealed) return '';
  return achievement.tiers
    .flatMap((tier, i) => [tierName(t, achievement.kind, i), tierDescription(t, locale, achievement, tier.threshold)])
    .concat(achievement.year ? [String(achievement.year)] : [])
    .join(' ')
    .toLowerCase();
}

export function sortTracks(list: Achievement[], sort: Sort): Achievement[] {
  if (sort === 'closest') {
    const key = (a: Achievement) => {
      const state = trackState(a);
      return state.next && state.revealed ? state.ratio : -1;
    };
    return [...list].sort((a, b) => key(b) - key(a));
  }
  if (sort === 'rarest') return [...list].sort((a, b) => showcaseScore(b) - showcaseScore(a));
  if (sort === 'recent') {
    return [...list].sort((a, b) => (latestUnlock(b) ?? '').localeCompare(latestUnlock(a) ?? ''));
  }
  return list;
}

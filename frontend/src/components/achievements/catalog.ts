import type { ElementType } from 'react';
import { isTranslationKey, type TFunction } from '@/i18n';
import { ACHIEVEMENT_FALLBACK_ICON, ACHIEVEMENT_ICONS } from '@/lib/icons';
import {
  ACHIEVEMENT_RARITIES,
  type Achievement,
  type AchievementRarity,
  type AchievementTier,
} from '@/types/profile';

export type AchievementUnit = 'count' | 'hours' | 'days' | 'years';

// Unit per kind (backend app/services/achievements/catalog.py); everything else is a plain count.
const UNITS: Record<string, AchievementUnit> = {
  hours_total: 'hours',
  hours_games: 'hours',
  hours_watch: 'hours',
  streak: 'days',
  journal_days: 'days',
  devotion: 'days',
  classics: 'years',
  year_days: 'days',
};

export function kindIcon(kind: string): ElementType {
  return ACHIEVEMENT_ICONS[kind] ?? ACHIEVEMENT_FALLBACK_ICON;
}

export function kindUnit(kind: string): AchievementUnit {
  return UNITS[kind] ?? 'count';
}

export interface RarityStyle {
  rim: string; // CSS background of the medallion rim
  face: string; // CSS background of the inner face
  ink: string; // emblem and accent color
  glow?: string; // pulsing glow for rarer tiers
}

export const RARITY_STYLE: Record<AchievementRarity, RarityStyle> = {
  Bronze: {
    rim: 'linear-gradient(135deg, #f6c39a 0%, #a3602f 38%, #e9a873 62%, #6b391a 100%)',
    face: 'radial-gradient(circle at 50% 28%, #4a2c18 0%, #1c110a 70%)',
    ink: '#f0ad74',
  },
  Silver: {
    rim: 'linear-gradient(135deg, #ffffff 0%, #8f98a3 40%, #eef2f6 62%, #5d6570 100%)',
    face: 'radial-gradient(circle at 50% 28%, #39414b 0%, #12151a 70%)',
    ink: '#eef3f9',
  },
  Gold: {
    rim: 'linear-gradient(135deg, #fff3b0 0%, #d39a1c 40%, #ffe27a 62%, #8a5806 100%)',
    face: 'radial-gradient(circle at 50% 28%, #57400d 0%, #1c1303 70%)',
    ink: '#ffd257',
    glow: 'rgba(255, 196, 70, 0.6)',
  },
  Platinum: {
    rim: 'linear-gradient(135deg, #ffffff 0%, #9fd8ff 32%, #f2fbff 52%, #6f9fd6 78%, #ffffff 100%)',
    face: 'radial-gradient(circle at 50% 28%, #1d4560 0%, #07131c 70%)',
    ink: '#bff0ff',
    glow: 'rgba(130, 215, 255, 0.6)',
  },
  Mythic: {
    rim: 'conic-gradient(from 0deg, #ff4fd8, #7a5cff, #3de0ff, #3dff9e, #ffe14a, #ff7a3d, #ff4fd8)',
    face: 'radial-gradient(circle at 50% 28%, #4a1670 0%, #12041f 72%)',
    ink: '#ff9cf0',
    glow: 'rgba(214, 92, 255, 0.7)',
  },
};

export function rarityRank(rarity: AchievementRarity): number {
  return ACHIEVEMENT_RARITIES.indexOf(rarity);
}

// XP per unlocked tier; mirrors RARITY_POINTS in the backend.
export const RARITY_POINTS: Record<AchievementRarity, number> = {
  Bronze: 20,
  Silver: 50,
  Gold: 100,
  Platinum: 200,
  Mythic: 500,
};

// Collector rank by level: [min level, "achievementRank.<index>"].
const RANK_LEVELS = [1, 5, 10, 15, 20, 25, 30, 40];

export function rankName(t: TFunction, level: number): string {
  let index = 0;
  RANK_LEVELS.forEach((min, i) => {
    if (level >= min) index = i;
  });
  const key = `achievementRank.${index}`;
  return isTranslationKey(key) ? t(key) : String(level);
}

// --- track state -------------------------------------------------------------------------

export interface TrackState {
  current: AchievementTier | null; // highest unlocked tier
  currentIndex: number; // -1 when nothing is unlocked
  next: AchievementTier | null; // next tier to work on
  nextIndex: number;
  ratio: number; // 0..1 progress from the previous threshold to the next one
  revealed: boolean; // false for locked secrets, and for masked ones in friend view
}

export function trackState(achievement: Achievement): TrackState {
  const currentIndex = achievement.tiers.reduce((best, tier, i) => (tier.unlocked ? i : best), -1);
  const nextIndex = achievement.tiers.findIndex((tier) => !tier.unlocked);
  const next = nextIndex >= 0 ? achievement.tiers[nextIndex] : null;
  let ratio = 1;
  if (next) {
    ratio = Math.max(0, Math.min(1, achievement.value / next.threshold));
  } else if (achievement.star_step) {
    const last = achievement.tiers[achievement.tiers.length - 1].threshold;
    ratio = ((achievement.value - last) % achievement.star_step) / achievement.star_step;
  }
  return {
    current: currentIndex >= 0 ? achievement.tiers[currentIndex] : null,
    currentIndex,
    next,
    nextIndex,
    ratio,
    revealed: !achievement.secret || (currentIndex >= 0 && !achievement.masked),
  };
}

// Sort key for showing off: rarest unlocked tier, then stars, then most recent unlock.
export function showcaseScore(achievement: Achievement): number {
  const { current } = trackState(achievement);
  if (!current) return -1;
  return rarityRank(current.rarity) * 1000 + Math.min(achievement.stars, 99) * 10;
}

export function latestUnlock(achievement: Achievement): string | null {
  return achievement.tiers.reduce<string | null>(
    (latest, tier) => (tier.unlocked_at && (!latest || tier.unlocked_at > latest) ? tier.unlocked_at : latest),
    null,
  );
}

// --- text --------------------------------------------------------------------------------

// 1 stays a number, so that t() finds the singular text.
function countParam(locale: string, value: number): string | number {
  return value === 1 ? 1 : formatNumber(locale, value);
}

export function formatNumber(locale: string, value: number): string {
  return value.toLocaleString(locale);
}

export function formatAmount(t: TFunction, locale: string, kind: string, value: number): string {
  return t(`achievementUnit.${kindUnit(kind)}`, { count: countParam(locale, value) });
}

// Name of one tier; falls back to the last named tier plus a roman numeral.
export function tierName(t: TFunction, kind: string, index: number): string {
  for (let i = Math.max(index, 0); i >= 0; i -= 1) {
    const key = `achievement.${kind}.${i}`;
    if (isTranslationKey(key)) return i === index ? t(key) : `${t(key)} ${roman(index + 1)}`;
  }
  return kind;
}

export function tierDescription(
  t: TFunction,
  locale: string,
  achievement: Achievement,
  threshold: number,
): string {
  const key = `achievement.${achievement.kind}.desc`;
  if (!isTranslationKey(key)) return '';
  return t(key, { count: countParam(locale, threshold), year: achievement.year ?? '' });
}

function roman(value: number): string {
  const numerals: [number, string][] = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let rest = value;
  let out = '';
  for (const [n, s] of numerals) {
    while (rest >= n) {
      out += s;
      rest -= n;
    }
  }
  return out;
}

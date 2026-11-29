import type { AchievementRarity } from '@/types/profile';

// Rim of the level medallion: a new metal every 10 levels.
export function levelRarity(level: number): AchievementRarity {
  if (level >= 40) return 'Mythic';
  if (level >= 30) return 'Platinum';
  if (level >= 20) return 'Gold';
  if (level >= 10) return 'Silver';
  return 'Bronze';
}

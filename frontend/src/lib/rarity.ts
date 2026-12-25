export const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const;
export type Rarity = (typeof RARITIES)[number];

interface RarityStyle {
  // Stored ratings (1-10) shown as this rarity.
  ratings: readonly number[];
  // What picking it stores. A title that already has the rarity keeps its exact rating.
  saves: number;
  ink: string;
  // Card frame: its width in px, its fill and the glow around it.
  width: number;
  edge: string;
  glow: string;
  hoverGlow: string;
  // Seconds for one turn of the frame's colors.
  spin?: number;
}

// Ratings are always stored as 1 to 10. A rarity is only another way to show them, like stars and points.
export const RARITY: Record<Rarity, RarityStyle> = {
  common: {
    ratings: [1, 2, 3, 4],
    saves: 4,
    ink: '#b4b4b8',
    width: 1.5,
    edge: '#5d5d63',
    glow: 'none',
    hoverGlow: '0 0 14px #5d5d6399',
  },
  uncommon: {
    ratings: [5, 6],
    saves: 6,
    ink: '#5fd07a',
    width: 2,
    edge: '#46b563',
    glow: '0 0 10px #46b56355',
    hoverGlow: '0 0 20px #46b563aa',
  },
  rare: {
    ratings: [7],
    saves: 7,
    ink: '#58a6ff',
    width: 2.5,
    edge: 'linear-gradient(150deg, #8cc4ff, #2d7ff0 45%, #1c56b8)',
    glow: '0 0 16px #3d8dff80',
    hoverGlow: '0 0 28px #3d8dffcc',
  },
  epic: {
    ratings: [8, 9],
    saves: 8,
    ink: '#c184ff',
    width: 3,
    edge: 'conic-gradient(#e2b8ff, #8b3df0 20%, #4a159c 45%, #d06bff 65%, #8b3df0 82%, #e2b8ff)',
    glow: '0 0 22px #a24dffa6',
    hoverGlow: '0 0 36px #b264ff',
    spin: 9,
  },
  legendary: {
    ratings: [10],
    saves: 10,
    ink: '#ffc94d',
    width: 3.5,
    edge: 'conic-gradient(#fff6cf, #ffbf3a 14%, #a8650a 34%, #ffe08a 50%, #ffbf3a 64%, #a8650a 84%, #fff6cf)',
    glow: '0 0 28px #ffb52ecc, 0 0 48px #ff9a1a44',
    hoverGlow: '0 0 40px #ffb52e',
    spin: 5,
  },
};

// The rarity of a stored rating; averages count as the nearest whole rating.
export function rarityOf(rating: number): Rarity {
  const whole = Math.round(rating);
  return RARITIES.find((rarity) => whole <= Math.max(...RARITY[rarity].ratings)) ?? 'legendary';
}

import type { TranslationKey } from '@/i18n';

// "In that time you could also have…" comparisons for the recap time slide.
// minutes = how long one unit takes (one flight, one egg, one km at that speed).
export interface FunEquivalent {
  id: string;
  emoji: string;
  minutes: number;
  kind: 'travel' | 'screen' | 'food' | 'space' | 'body' | 'silly';
}

export const FUN_EQUIVALENTS: FunEquivalent[] = [
  { id: 'sydney', emoji: '✈️', minutes: 1320, kind: 'travel' },
  { id: 'walk', emoji: '🚶', minutes: 12, kind: 'travel' },
  { id: 'ice', emoji: '🚄', minutes: 360, kind: 'travel' },
  { id: 'lotr', emoji: '🧙', minutes: 683, kind: 'screen' },
  { id: 'tatort', emoji: '🕵️', minutes: 90, kind: 'screen' },
  { id: 'friends', emoji: '🛋️', minutes: 5192, kind: 'screen' },
  { id: 'starWars', emoji: '🌌', minutes: 1268, kind: 'screen' },
  { id: 'potter', emoji: '⚡', minutes: 1179, kind: 'screen' },
  { id: 'titanic', emoji: '🚢', minutes: 195, kind: 'screen' },
  { id: 'eggs', emoji: '🥚', minutes: 10, kind: 'food' },
  { id: 'popcorn', emoji: '🍿', minutes: 3, kind: 'food' },
  { id: 'sourdough', emoji: '🍞', minutes: 1440, kind: 'food' },
  { id: 'pizza', emoji: '🍕', minutes: 30, kind: 'food' },
  { id: 'coffee', emoji: '☕', minutes: 5, kind: 'food' },
  { id: 'iss', emoji: '🛰️', minutes: 92, kind: 'space' },
  { id: 'moon', emoji: '🌕', minutes: 4560, kind: 'space' },
  { id: 'sunlight', emoji: '☀️', minutes: 16.6, kind: 'space' },
  { id: 'naps', emoji: '😴', minutes: 20, kind: 'body' },
  { id: 'marathon', emoji: '🏃', minutes: 270, kind: 'body' },
  { id: 'teeth', emoji: '🪥', minutes: 2, kind: 'body' },
  { id: 'nights', emoji: '🛌', minutes: 480, kind: 'body' },
  { id: 'tour', emoji: '🚴', minutes: 4980, kind: 'body' },
  { id: 'bohemian', emoji: '🎸', minutes: 5.92, kind: 'silly' },
  { id: 'snail', emoji: '🐌', minutes: 1200, kind: 'silly' },
  { id: 'sloth', emoji: '🦥', minutes: 250, kind: 'silly' },
  { id: 'minecraft', emoji: '⛏️', minutes: 20, kind: 'silly' },
  { id: 'warAndPeace', emoji: '📚', minutes: 1920, kind: 'silly' },
  { id: 'rubik', emoji: '🧩', minutes: 3, kind: 'silly' },
  { id: 'everest', emoji: '🏔️', minutes: 57600, kind: 'silly' },
  { id: 'rickroll', emoji: '🕺', minutes: 3.55, kind: 'silly' },
];

export function funKey(item: FunEquivalent): TranslationKey {
  return `recap.fun.${item.id}` as TranslationKey;
}

// Small seeded random generator, so a recap shows the same picks until shuffled.
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Up to `count` comparisons of different kinds whose result is a readable number (1.5 to 99,999).
export function pickFunEquivalents(
  totalMinutes: number,
  seed: number,
  count = 3,
): { item: FunEquivalent; times: number }[] {
  const random = seededRandom(seed);
  const usable = FUN_EQUIVALENTS.map((item) => ({ item, times: totalMinutes / item.minutes }))
    .filter(({ times }) => times >= 1.5 && times < 100000)
    .map((pick) => ({ pick, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ pick }) => pick);
  const picks: typeof usable = [];
  for (const pick of usable) {
    if (picks.length === count) break;
    if (!picks.some(({ item }) => item.kind === pick.item.kind)) picks.push(pick);
  }
  return picks;
}

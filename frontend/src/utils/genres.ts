import type { TFunction } from '@/i18n';
import type { MediaItem } from '@/types/media';

// Display groups for stored genre names. Stored data stays as the provider sent it.
type GenreGroup =
  | 'action' | 'adventure' | 'animation' | 'arcade' | 'biography' | 'cards' | 'classics' | 'comedy' | 'comics'
  | 'crime' | 'documentary' | 'drama' | 'family' | 'fantasy' | 'fiction' | 'fighting' | 'history' | 'horror'
  | 'indie' | 'moba' | 'music' | 'mystery' | 'news' | 'pinball' | 'platform' | 'pointAndClick' | 'puzzle'
  | 'quiz' | 'racing' | 'reality' | 'romance' | 'rpg' | 'scifi' | 'shooter' | 'simulation' | 'soap' | 'sport'
  | 'strategy' | 'tactical' | 'talk' | 'thriller' | 'tvMovie' | 'visualNovel' | 'war' | 'western';

const UNKNOWN_PREFIX = 'raw:';
export const NO_GENRE = 'none';
// A display group, a stored name without a group, or "no genre".
export type GenreKey = GenreGroup | `raw:${string}` | typeof NO_GENRE;
// With several genres selected: at least one of them, or all of them.
export type GenreMode = 'any' | 'all';

// Exact names used by IGDB and TMDB (lower case), plus Open Library's plain "Fiction" subjects.
const GROUPS_BY_NAME: Record<string, GenreGroup[]> = {
  // IGDB
  'point-and-click': ['pointAndClick'],
  fighting: ['fighting'],
  shooter: ['shooter'],
  music: ['music'],
  platform: ['platform'],
  puzzle: ['puzzle'],
  racing: ['racing'],
  'real time strategy (rts)': ['strategy'],
  'turn-based strategy (tbs)': ['strategy'],
  strategy: ['strategy'],
  'role-playing (rpg)': ['rpg'],
  simulator: ['simulation'],
  sport: ['sport'],
  tactical: ['tactical'],
  "hack and slash/beat 'em up": ['action'],
  'quiz/trivia': ['quiz'],
  pinball: ['pinball'],
  adventure: ['adventure'],
  indie: ['indie'],
  arcade: ['arcade'],
  'visual novel': ['visualNovel'],
  'card & board game': ['cards'],
  moba: ['moba'],
  // TMDB
  action: ['action'],
  'action & adventure': ['action', 'adventure'],
  animation: ['animation'],
  comedy: ['comedy'],
  crime: ['crime'],
  documentary: ['documentary'],
  drama: ['drama'],
  family: ['family'],
  kids: ['family'],
  fantasy: ['fantasy'],
  history: ['history'],
  horror: ['horror'],
  mystery: ['mystery'],
  news: ['news'],
  reality: ['reality'],
  romance: ['romance'],
  'science fiction': ['scifi'],
  'sci-fi & fantasy': ['scifi', 'fantasy'],
  soap: ['soap'],
  talk: ['talk'],
  'tv movie': ['tvMovie'],
  thriller: ['thriller'],
  war: ['war'],
  'war & politics': ['war'],
  western: ['western'],
  // Open Library
  fiction: ['fiction'],
  'fiction, general': ['fiction'],
  'general fiction': ['fiction'],
};

// Open Library sends free subjects ("Detective and mystery stories"), so those are matched by word.
const GROUPS_BY_WORD: [RegExp, GenreGroup][] = [
  [/\b(sci-?fi|science[- ]fiction|cyberpunk|dystopian?s?|space opera)\b/, 'scifi'],
  [/\b(fantasy|fairy tales?)\b/, 'fantasy'],
  [/\b(crime|detectives?|murder)\b/, 'crime'],
  [/\bmyster(y|ies)\b/, 'mystery'],
  [/\b(thrillers?|suspense|spy stories|spy fiction)\b/, 'thriller'],
  [/\b(horror|ghost stories)\b/, 'horror'],
  [/\b(romance|love stories|romantic)\b/, 'romance'],
  [/\badventures?\b/, 'adventure'],
  [/\baction\b/, 'action'],
  [/\b(comedy|comedies|humou?r|humorous)\b/, 'comedy'],
  [/\bdrama\b/, 'drama'],
  [/\b(comics?|graphic novels?|manga)\b/, 'comics'],
  [/\b(juvenile|children('s|s)?)\b/, 'family'],
  [/\b(auto)?biograph(y|ies|ical)\b|\bmemoirs?\b/, 'biography'],
  [/\b(historical|history(?! and criticism))\b/, 'history'],
  [/\bwar\b/, 'war'],
  [/\bwestern (stories|fiction)\b|\bwesterns\b/, 'western'],
  [/\b(classics?|classic literature)\b/, 'classics'],
  [/\bmusic\b/, 'music'],
  [/\bsports?\b/, 'sport'],
];

// Lower-case stored name -> groups. Also merges spellings of an unknown name that differ only in case.
const cache = new Map<string, GenreKey[]>();

export function genreKeys(rawName: string): GenreKey[] {
  const name = rawName.trim();
  const lower = name.toLowerCase().replace(/’/g, "'");
  if (!lower) return [];
  let keys = cache.get(lower);
  if (!keys) {
    keys = Object.hasOwn(GROUPS_BY_NAME, lower)
      ? GROUPS_BY_NAME[lower]
      : GROUPS_BY_WORD.filter(([pattern]) => pattern.test(lower)).map(([, group]) => group);
    if (keys.length === 0) keys = [`${UNKNOWN_PREFIX}${name}` as GenreKey];
    cache.set(lower, keys);
  }
  return keys;
}

// Every genre of an entry once; entries without any get NO_GENRE.
export function genresOf(item: MediaItem): GenreKey[] {
  const keys = new Set((item.genres ?? []).flatMap(genreKeys));
  return keys.size > 0 ? [...keys] : [NO_GENRE];
}

// No genres selected = everything matches.
export function matchesGenres(item: MediaItem, selected: readonly GenreKey[], mode: GenreMode): boolean {
  if (selected.length === 0) return true;
  const own = genresOf(item);
  return mode === 'all' ? selected.every((key) => own.includes(key)) : selected.some((key) => own.includes(key));
}

export function countGenres(items: readonly MediaItem[]): Map<GenreKey, number> {
  const counts = new Map<GenreKey, number>();
  for (const item of items) {
    for (const key of genresOf(item)) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

export function genreLabel(t: TFunction, key: GenreKey): string {
  return key.startsWith(UNKNOWN_PREFIX)
    ? key.slice(UNKNOWN_PREFIX.length)
    : t(`genre.${key as GenreGroup | typeof NO_GENRE}`);
}

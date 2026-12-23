// Client-side fuzzy title matching: ignores case, accents and punctuation, tolerates small typos,
// and accepts initials ("lotr") or squashed words ("spiderman" for "Spider-Man").

import type { MediaItem } from '@/types/media';

const APOSTROPHES = /['’‘`´]/g;
const COMBINING_MARKS = /\p{M}+/gu;
const SEPARATORS = /[^\p{L}\p{N}]+/gu;
// Skipped for initials matching, so "lotr" finds "The Lord of the Rings".
const LEADING_ARTICLES = new Set(['the', 'a', 'an', 'der', 'die', 'das', 'ein', 'eine']);

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFKD')
    .replace(COMBINING_MARKS, '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe')
    .replace(/ø/g, 'o')
    .replace(/ł/g, 'l')
    .replace(APOSTROPHES, '')
    .replace(SEPARATORS, ' ')
    .trim();
}

// Optimal string alignment distance (Levenshtein plus adjacent swaps).
function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const rows: number[][] = [];
  for (let i = 0; i <= a.length; i++) rows.push([i]);
  for (let j = 1; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, rows[i - 2][j - 2] + 1);
      }
      rows[i][j] = best;
    }
  }
  return rows[a.length][b.length];
}

function allowedTypos(token: string): number {
  if (token.length <= 3) return 0;
  if (token.length <= 6) return 1;
  return 2;
}

// 0 = no match; 1 = prefix; lower values for weaker matches.
function tokenWordScore(token: string, word: string): number {
  if (word.startsWith(token)) return 1;
  if (token.length >= 3 && word.includes(token)) return 0.8;
  const typos = allowedTypos(token);
  if (typos === 0) return 0;
  // Compare against the whole word and against its prefixes, so typos work while still typing.
  let best = editDistance(token, word);
  for (let len = token.length - 1; len <= token.length + 1; len++) {
    if (len > 0 && len < word.length) best = Math.min(best, editDistance(token, word.slice(0, len)));
  }
  return best <= typos ? 0.5 - best * 0.1 : 0;
}

export type FuzzyMatcher = (target: string) => number;

// Returns a scorer for one query: 0 means no match, higher means a better match.
// An empty query matches everything with the same score.
export function createFuzzyMatcher(query: string): FuzzyMatcher {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return () => 1;
  const queryTokens = normalizedQuery.split(' ');
  const queryCompact = queryTokens.join('');

  return (target) => {
    const normalized = normalizeSearchText(target);
    if (!normalized) return 0;
    const words = normalized.split(' ');
    const compact = words.join('');

    if (compact === queryCompact) return 100;
    if (compact.startsWith(queryCompact)) return 90;
    if (compact.includes(queryCompact)) return 80;
    if (queryCompact.length >= 2) {
      const initials = words.map((w) => w[0]).join('');
      const skipArticle = words.length > 1 && LEADING_ARTICLES.has(words[0]);
      if (initials.startsWith(queryCompact) || (skipArticle && initials.slice(1).startsWith(queryCompact))) {
        return 70;
      }
    }

    let total = 0;
    for (const token of queryTokens) {
      let best = 0;
      for (const word of words) {
        best = Math.max(best, tokenWordScore(token, word));
        if (best === 1) break;
      }
      if (best === 0) return 0;
      total += best;
    }
    return 40 + 20 * (total / queryTokens.length);
  };
}

// Lower-case text of everything besides the title that the library search covers, one value per line.
export function creditSearchText(item: MediaItem): string {
  return [
    item.original_title,
    ...(item.franchises ?? []),
    ...(item.developers ?? []),
    ...(item.directors ?? []),
    ...(item.creators ?? []),
    ...(item.authors ?? []),
  ]
    .filter(Boolean)
    .join('\n')
    .toLowerCase();
}

// Filters items by fuzzy title match, best matches first (stable for equal scores).
export function fuzzyFilter<T>(items: readonly T[], query: string, getText: (item: T) => string): T[] {
  if (!normalizeSearchText(query)) return [...items];
  const match = createFuzzyMatcher(query);
  return items
    .map((item, index) => ({ item, index, score: match(getText(item)) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((entry) => entry.item);
}

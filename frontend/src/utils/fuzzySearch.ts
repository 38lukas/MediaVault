// Client-side fuzzy title matching: ignores case, accents, punctuation and missing or extra spaces, tolerates
// small typos, treats "VII" as "7", and accepts initials ("lotr", "gta 5").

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

// Whether some beginning of `text` equals `query` with at most `typos` letters wrong, missing, extra or swapped
// (optimal string alignment distance).
function beginsLike(query: string, text: string, typos: number): boolean {
  const width = Math.min(text.length, query.length + typos);
  let beforeLast: number[] = [];
  let last = Array.from({ length: width + 1 }, (_, column) => column);
  for (let i = 1; i <= query.length; i++) {
    const row = [i];
    let smallest = i;
    for (let j = 1; j <= width; j++) {
      const cost = query[i - 1] === text[j - 1] ? 0 : 1;
      let best = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + cost);
      if (i > 1 && j > 1 && query[i - 1] === text[j - 2] && query[i - 2] === text[j - 1]) {
        best = Math.min(best, beforeLast[j - 2] + 1);
      }
      row.push(best);
      if (best < smallest) smallest = best;
    }
    if (smallest > typos) return false;
    beforeLast = last;
    last = row;
  }
  // Short words need their full length: "halo" must not find "Hallowed".
  return query.length < 5 ? last[text.length] <= typos : last.some((distance) => distance <= typos);
}

// From this score on the whole title was typed.
export const EXACT_MATCH = 98;

// "I" is left out: it is a word far more often than a number.
const ROMAN_NUMERALS = ['ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv', 'xvi'];
const ROMAN_TO_DIGITS = new Map(ROMAN_NUMERALS.map((numeral, index) => [numeral, String(index + 2)]));
const JOINERS = new Set(['and', 'und']);
const UMLAUTS: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ø: 'oe', å: 'aa' };
const HAS_UMLAUT = /[äöüøå]/;

interface PreparedTitle {
  words: string[]; // As written, "and" for "&".
  numbered: string[]; // Same words with roman numerals as digits.
  starts: string[]; // Title text without spaces, from each word on.
  numberedStarts: string[];
  initials: string[]; // First letters with numbers in full, e.g. "ff7" and "ffvii".
  firstWord: number; // 1 when the title begins with an article.
}

function prepareWords(normalized: string): PreparedTitle {
  const words = normalized.split(' ');
  const numbered = words.map((word, index) => (index > 0 && ROMAN_TO_DIGITS.get(word)) || word);
  const startsOf = (list: string[]) => {
    const starts: string[] = new Array(list.length);
    let rest = '';
    for (let index = list.length - 1; index >= 0; index--) starts[index] = rest = list[index] + rest;
    return starts;
  };
  const starts = startsOf(words);
  const initialsOf = (list: string[]) =>
    list.map((word, index) => (/^\d/.test(numbered[index]) ? word : word[0])).join('');
  const firstWord = words.length > 1 && LEADING_ARTICLES.has(words[0]) ? 1 : 0;
  const initials = [initialsOf(numbered), initialsOf(words)];
  if (firstWord) initials.push(...initials.map((letters) => letters.slice(1)));
  return {
    words,
    numbered,
    starts,
    numberedStarts: numbered.some((word, index) => word !== words[index]) ? startsOf(numbered) : starts,
    initials: [...new Set(initials)],
    firstWord,
  };
}

// The text itself plus its "ae/oe/ue" spelling when it has umlauts.
function spellings(text: string): string[] {
  const joined = text.replace(/&|\s\+\s/g, ' and ');
  const lower = joined.normalize('NFC').toLowerCase();
  const plain = normalizeSearchText(joined);
  if (!HAS_UMLAUT.test(lower)) return [plain];
  return [plain, normalizeSearchText(lower.replace(/[äöüøå]/g, (letter) => UMLAUTS[letter]))];
}

// Titles are matched again on every keystroke, so their prepared form is kept.
const preparedTitles = new Map<string, PreparedTitle[]>();
const MAX_PREPARED_TITLES = 20_000;

function prepareTitle(title: string): PreparedTitle[] {
  let prepared = preparedTitles.get(title);
  if (!prepared) {
    prepared = spellings(title).filter(Boolean).map(prepareWords);
    if (preparedTitles.size >= MAX_PREPARED_TITLES) preparedTitles.clear();
    preparedTitles.set(title, prepared);
  }
  return prepared;
}

function allowedTypos(length: number): number {
  if (length <= 3) return 0;
  return length <= 7 ? 1 : 2;
}

function startsWithTypos(query: string, text: string): boolean {
  const typos = allowedTypos(query.length);
  return typos > 0 && text.length >= query.length - typos && beginsLike(query, text, typos);
}

// 0 = no match, 1 = the word itself, lower for weaker matches.
function wordScore(token: string, title: PreparedTitle, allowTypos: boolean): number {
  const { words, numbered, starts } = title;
  const digits = ROMAN_TO_DIGITS.get(token);
  if (words.includes(token) || numbered.includes(token) || (digits && numbered.includes(digits))) return 1;
  if (JOINERS.has(token) && words.some((word) => JOINERS.has(word))) return 1;
  if (words.some((word) => word.startsWith(token))) return 0.9;
  if (/^\d+$/.test(token)) return 0;
  // Two words typed as one, e.g. "ofwar" in "God of War".
  if (token.length >= 3 && starts.some((start) => start.startsWith(token))) return 0.8;
  if (token.length >= 2 && title.initials.some((letters) => letters.startsWith(token))) return 0.7;
  if (token.length >= 3 && words.some((word) => word.includes(token))) return 0.6;
  return allowTypos && words.some((word) => startsWithTypos(token, word)) ? 0.3 : 0;
}

// Average word score, 0 if a word is missing.
function tokensScore(tokens: string[], title: PreparedTitle, allowTypos: boolean): number {
  let total = 0;
  for (const token of tokens) {
    const score = wordScore(token, title, allowTypos);
    // "the" and "and" may be missing from the title as long as another word is left.
    const optional = tokens.length > 1 && (LEADING_ARTICLES.has(token) || JOINERS.has(token));
    if (score === 0 && !optional) return 0;
    total += score;
  }
  return total / tokens.length;
}

interface PreparedQuery {
  tokens: string[];
  splitTokens: string[]; // "witcher3" as "witcher", "3".
  compact: string;
  numberedCompact: string;
  numbers: string[];
}

function prepareQuery(normalized: string): PreparedQuery {
  const tokens = normalized.split(' ');
  const splitTokens = normalized.replace(/(\p{L})(?=\d)|(\d)(?=\p{L})/gu, '$& ').split(' ');
  return {
    tokens,
    splitTokens,
    compact: tokens.join(''),
    numberedCompact: tokens.map((token, index) => (index > 0 && ROMAN_TO_DIGITS.get(token)) || token).join(''),
    numbers: splitTokens.filter((token) => /^\d/.test(token)),
  };
}

function scoreTitle(query: PreparedQuery, title: PreparedTitle, allowTypos: boolean): number {
  const { compact, numberedCompact, tokens, splitTokens } = query;
  const { starts, numberedStarts, firstWord } = title;

  // Where the query, read without spaces, begins at a word of the title.
  for (let index = 0; index < starts.length; index++) {
    const start = starts[index].startsWith(compact);
    if (!start && !numberedStarts[index].startsWith(numberedCompact)) continue;
    const rest = start ? starts[index].length - compact.length : numberedStarts[index].length - numberedCompact.length;
    if (rest === 0 && index === 0) return 100;
    if (rest === 0 && index <= firstWord) return 98;
    // One letter would match nearly every title, so it only counts at the beginning.
    if (index > firstWord && compact.length < 2) break;
    const wholeWords = rest === 0 || starts.some((other) => other.length === rest);
    return (index <= firstWord ? 90 : 80) + (wholeWords ? 5 : 0);
  }
  if (compact.length < 2) return 0;

  // Two initials fit many titles by chance, so they rank with the typos.
  if ((compact.length > 2 || allowTypos) && title.initials.some((letters) => letters.startsWith(compact))) return 75;
  if (compact.length < 3 && tokens.length === 1) return 0;

  let score = tokensScore(tokens, title, allowTypos);
  if (score === 0 && splitTokens.length > tokens.length) score = tokensScore(splitTokens, title, allowTypos);
  if (score > 0) return 40 + 30 * score;
  // Typo and wrong space at once, e.g. "god ofwra"; a different number is a different title, not a typo.
  return allowTypos &&
    compact.length >= 6 &&
    query.numbers.every((number) => title.numbered.includes(number)) &&
    starts.some((start) => startsWithTypos(compact, start))
    ? 30
    : 0;
}

export type FuzzyMatcher = (target: string) => number;

// Returns a scorer for one query: 0 means no match, higher means a better match.
// An empty query matches everything with the same score.
function createFuzzyMatcher(query: string, allowTypos: boolean): FuzzyMatcher {
  const queries = spellings(query).filter(Boolean).map(prepareQuery);
  // Only symbols or emoji were typed, or nothing at all.
  if (queries.length === 0) {
    const raw = query.trim().toLowerCase();
    return (target) => (target.toLowerCase().includes(raw) ? 100 : 0);
  }

  return (target) => {
    let best = 0;
    for (const title of prepareTitle(target)) {
      for (const prepared of queries) best = Math.max(best, scoreTitle(prepared, title, allowTypos));
    }
    return best;
  };
}

// Franchises, studios and people of an entry, which the library search covers besides the title.
export function creditNames(item: MediaItem): string[] {
  return [
    ...(item.franchises ?? []),
    ...(item.developers ?? []),
    ...(item.directors ?? []),
    ...(item.creators ?? []),
    ...(item.authors ?? []),
  ].filter(Boolean);
}

// Scores of all matching items. Typos are only considered when nothing fits as typed.
export function fuzzyScores<T>(
  items: readonly T[],
  query: string,
  scoreItem: (item: T, match: FuzzyMatcher) => number,
): Map<T, number> {
  const scores = new Map<T, number>();
  for (const allowTypos of [false, true]) {
    const match = createFuzzyMatcher(query, allowTypos);
    for (const item of items) {
      const score = scoreItem(item, match);
      if (score > 0) scores.set(item, score);
    }
    if (scores.size > 0) break;
  }
  return scores;
}

// Filters items by fuzzy title match, best matches first (stable for equal scores).
export function fuzzyFilter<T>(items: readonly T[], query: string, getText: (item: T) => string): T[] {
  if (!query.trim()) return [...items];
  return [...fuzzyScores(items, query, (item, match) => match(getText(item)))]
    .sort((a, b) => b[1] - a[1])
    .map(([item]) => item);
}

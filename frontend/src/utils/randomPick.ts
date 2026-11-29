import { matchesTypeFilter, type MediaItem, type TypeFilter } from '@/types/media';

// Planned statuses the picker draws from; wishlist (not owned yet) only when asked for.
const QUEUE_STATUSES = new Set(['Backlog', 'Watchlist']);

export interface PickFilters {
  typeFilter: TypeFilter;
  genres: readonly string[]; // Empty = any genre; otherwise the entry needs at least one of them.
  includeWishlist: boolean;
}

// Planned entries of the chosen type, ignoring the genre filter (used to offer genre options).
export function plannedEntries(items: readonly MediaItem[], typeFilter: TypeFilter, includeWishlist: boolean) {
  return items.filter(
    (item) =>
      (QUEUE_STATUSES.has(item.status) || (includeWishlist && item.status === 'Wishlist')) &&
      matchesTypeFilter(item.media_type, typeFilter),
  );
}

// Entries the picker may choose from.
export function pickCandidates(items: readonly MediaItem[], filters: PickFilters): MediaItem[] {
  const planned = plannedEntries(items, filters.typeFilter, filters.includeWishlist);
  if (filters.genres.length === 0) return planned;
  return planned.filter((item) => item.genres?.some((genre) => filters.genres.includes(genre)));
}

// Sorted, unique genres across entries.
export function genresOf(items: readonly MediaItem[]): string[] {
  return [...new Set(items.flatMap((item) => item.genres ?? []))].sort((a, b) => a.localeCompare(b));
}

// A random candidate, avoiding the previous pick when there is any alternative.
export function pickRandom(candidates: readonly MediaItem[], previousId?: number | null): MediaItem | null {
  const pool = candidates.length > 1 ? candidates.filter((item) => item.id !== previousId) : candidates;
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

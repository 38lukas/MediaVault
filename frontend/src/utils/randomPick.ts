import { matchesTypeFilter, type MediaItem, type TypeFilter } from '@/types/media';
import { matchesGenres, type GenreKey, type GenreMode } from '@/utils/genres';

// Planned statuses the picker draws from; wishlist (not owned yet) only when asked for.
const QUEUE_STATUSES = new Set(['Backlog', 'Watchlist']);

export interface PickFilters {
  typeFilter: TypeFilter;
  genres: readonly GenreKey[]; // Empty = any genre.
  genreMode: GenreMode;
  includeWishlist: boolean;
}

// Planned entries of the chosen type, ignoring the genre filter (used for the genre counts).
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
  return planned.filter((item) => matchesGenres(item, filters.genres, filters.genreMode));
}

// A random candidate, avoiding the previous pick when there is any alternative.
export function pickRandom(candidates: readonly MediaItem[], previousId?: number | null): MediaItem | null {
  const pool = candidates.length > 1 ? candidates.filter((item) => item.id !== previousId) : candidates;
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

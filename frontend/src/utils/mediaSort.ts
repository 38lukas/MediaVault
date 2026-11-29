import type { MediaItem, SortDirection, SortField } from '@/types/media';
import { dateValue, maxDateValue } from '@/utils/date';

// Default Asc/Desc applied when a sort field is selected
export const SORT_FIELD_DEFAULT_DIRECTION: Record<SortField, SortDirection> = {
  title: 'asc',
  status: 'asc',
  rating: 'desc',
  started_at: 'desc',
  finished_at: 'desc',
  months: 'desc',
  year: 'desc',
  last_played: 'desc',
};

// Latest journal day for an entry, or null when none are logged
function lastPlayedValue(item: MediaItem): number | null {
  return maxDateValue(...(item.played_dates ?? []));
}

// Title order; seasons of the same show follow the whole-show entry in season order
function compareTitles(a: MediaItem, b: MediaItem): number {
  const result = a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
  if (result !== 0) return result;
  return (a.season_number ?? 0) - (b.season_number ?? 0);
}

// Numeric ranks for status sorting (fused groups share a rank)
const STATUS_RANK: Record<string, number> = {
  Playing: 0,
  Watching: 0,
  Reading: 0,
  Active: 0,
  Finished: 1,
  Watched: 1,
  Read: 1,
  Played: 2,
  Shelved: 3,
  Dropped: 4,
  Backlog: 5,
  Watchlist: 5,
  Queue: 5,
  Wishlist: 6,
};

// Map a status label to a sort rank
export function getStatusRank(status: string): number {
  return STATUS_RANK[status] ?? 99;
}

// Within a divider group: most recently played first, undated last, then title
function compareRecentlyPlayed(a: MediaItem, b: MediaItem): number {
  const aDate = lastPlayedValue(a);
  const bDate = lastPlayedValue(b);
  if (aDate !== null && bDate !== null && aDate !== bDate) return bDate - aDate;
  if (aDate === null && bDate !== null) return 1;
  if (aDate !== null && bDate === null) return -1;
  return compareTitles(a, b);
}

// Compare nullable numbers; missing values always sort last regardless of direction
function compareNullable(a: number | null, b: number | null, direction: SortDirection): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return direction === 'asc' ? a - b : b - a;
}

// Sort media items by the active field and direction.
// Fields with dividers (status, rating, months, year) break ties by last played, newest first.
export function sortMediaItems(
  a: MediaItem,
  b: MediaItem,
  field: SortField,
  direction: SortDirection
): number {
  switch (field) {
    case 'title': {
      const result = compareTitles(a, b);
      return direction === 'asc' ? result : -result;
    }
    case 'status': {
      const result = getStatusRank(a.status) - getStatusRank(b.status);
      if (result !== 0) return direction === 'asc' ? result : -result;
      return compareRecentlyPlayed(a, b);
    }
    case 'rating':
      return (
        compareNullable(a.rating ?? null, b.rating ?? null, direction) || compareRecentlyPlayed(a, b)
      );
    case 'months':
    case 'year':
      return (
        compareNullable(dateValue(a.finished_at), dateValue(b.finished_at), direction) ||
        compareRecentlyPlayed(a, b)
      );
    case 'last_played':
      return (
        compareNullable(lastPlayedValue(a), lastPlayedValue(b), direction) || compareTitles(a, b)
      );
    case 'started_at':
      return compareNullable(dateValue(a.started_at), dateValue(b.started_at), direction);
    case 'finished_at':
      return compareNullable(dateValue(a.finished_at), dateValue(b.finished_at), direction);
  }
}

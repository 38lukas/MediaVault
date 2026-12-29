export interface MediaItem {
  id: number;
  username: string;
  created_at?: string | null; // Null for entries older than the timestamp columns.
  updated_at?: string | null;
  title: string;
  media_type: string;
  status: string;
  playtime?: number | null;
  release_date?: string | null;
  platforms?: string[] | null;
  franchises?: string[] | null;
  genres?: string[] | null;
  developers?: string[] | null;
  publishers?: string[] | null;
  directors?: string[] | null;
  creators?: string[] | null;
  production_companies?: string[] | null;
  runtime?: number | null; // Movie minutes.
  total_runtime?: number | null; // Series/anime: summed episode minutes of the show or season.
  last_air_date?: string | null;
  number_of_seasons?: number | null;
  number_of_episodes?: number | null;
  original_title?: string | null;
  season_number?: number | null;
  season_name?: string | null;
  authors?: string[] | null;
  first_publish_date?: string | null;
  number_of_pages?: number | null; // Books only.
  platform_played_on?: string | null;
  external_id: string;
  poster_path?: string | null;
  started_at?: string | null;
  finished_at?: string | null;
  rating?: number | null;
  played_dates?: string[] | null;
  rewatch_dates?: string[] | null;
  played_minutes?: Record<string, number> | null; // Games/DLC: journal day -> minutes.
  watched_episodes?: Record<string, number> | null; // Series/anime: journal day -> episodes.
  episodes_adjustment?: number | null; // Series/anime: manual correction of the watched total.
  number_of_rewatches?: number | null;
  is_favorite?: boolean;
  playtime_synced?: boolean; // Read-only: Steam keeps the playtime, so journal minutes must not be added to it.
  hide_season_name?: boolean;
  notes?: string | null; // Private notes / review; always null in friend view.
}

// A deleted entry the server can still restore; id is that of the deletion.
export type DeletedEntry = Pick<
  MediaItem,
  'id' | 'created_at' | 'title' | 'media_type' | 'external_id' | 'season_number' | 'season_name' | 'poster_path'
> & { deleted_at: string };

export const NOTES_MAX_LENGTH = 5000; // Mirrors backend NOTES_MAX_LENGTH.

export function hasRewatch(item: MediaItem): boolean {
  return (item.rewatch_dates?.length ?? 0) > 0 || (item.number_of_rewatches ?? 0) > 0;
}

export type MediaEntryPayload = Omit<MediaItem, 'id' | 'username'>;

// Supported media type values
export const MEDIA_TYPES = ['Game', 'DLC', 'Movie', 'Series', 'Anime', 'Book'] as const;
export type MediaType = (typeof MEDIA_TYPES)[number];

// Statuses allowed per media type (mirrors backend ALLOWED_STATUSES)
export const STATUSES_BY_TYPE: Record<MediaType, string[]> = {
  Game: ['Playing', 'Finished', 'Played', 'Shelved', 'Dropped', 'Backlog', 'Wishlist'],
  DLC: ['Playing', 'Finished', 'Played', 'Shelved', 'Dropped', 'Backlog', 'Wishlist'],
  Movie: ['Watching', 'Watched', 'Dropped', 'Watchlist'],
  Series: ['Watching', 'Watched', 'Shelved', 'Dropped', 'Watchlist'],
  Anime: ['Watching', 'Watched', 'Shelved', 'Dropped', 'Watchlist'],
  Book: ['Reading', 'Read', 'Dropped', 'Backlog']
};

// True when value is a known MediaType
export function isMediaType(value: string): value is MediaType {
  return (MEDIA_TYPES as readonly string[]).includes(value);
}

// True when the media type is Game or DLC
export function isGameType(mediaType: string): boolean {
  return mediaType === 'Game' || mediaType === 'DLC';
}

// True when the media type tracks a rewatch/replay count (everything except books)
export function supportsRewatches(mediaType: string): boolean {
  return mediaType !== 'Book';
}

// "Show: Season name" for season entries (just the season name if the title is empty), otherwise the plain title
export function formatMediaTitle(title: string, seasonName?: string | null): string {
  if (!seasonName) return title;
  return title.trim() ? `${title}: ${seasonName}` : seasonName;
}

// Display title for a library entry
export function mediaDisplayTitle(item: MediaItem): string {
  return formatMediaTitle(item.title, item.hide_season_name ? null : item.season_name);
}

export type CardSize = 0 | 1 | 2 | 3 | 4;
export const CARD_SIZE_DEFAULT = 2 as const;

// Card grid density options for the library toolbar
export const CARD_SIZE_OPTIONS: { value: CardSize; label: string }[] = [
  { value: 0, label: 'XL' },
  { value: 1, label: 'L' },
  { value: 2, label: 'M' },
  { value: 3, label: 'S' },
  { value: 4, label: 'XS' },
];

// True when value is a valid CardSize
export function isCardSize(value: unknown): value is CardSize {
  return value === 0 || value === 1 || value === 2 || value === 3 || value === 4;
}
export type TypeFilter = 'All' | 'Game/DLC' | 'Movie' | 'Series' | 'Anime' | 'Book';

export const RATING_FILTER_UNRATED = 'unrated' as const;
// One selectable rating in the library filter: a DB rating (1-10) or unrated
export type RatingFilter = number | typeof RATING_FILTER_UNRATED;
export type SortField =
  | 'title'
  | 'status'
  | 'started_at'
  | 'finished_at'
  | 'months'
  | 'year'
  | 'rating'
  | 'last_played';
export type SortDirection = 'asc' | 'desc';

// Shared sort fields for the library toolbar and settings (labels: sortFieldLabel in @/i18n/labels)
export const SORT_FIELDS: SortField[] = [
  'status',
  'title',
  'rating',
  'started_at',
  'finished_at',
  'last_played',
  'months',
  'year',
];

export interface UserSettings {
  username: string;
  joined_date: string | null; // Null for a friend who hides the profile header.
  default_sort_field: SortField;
  default_card_size: CardSize;
  default_type_filter: TypeFilter;
  avatar_path: string | null;
  // Unified status labels whose library sections start expanded; null = all of them.
  library_loaded_statuses: string[] | null;
  // Profile page elements the user hid (ids from PROFILE_SECTIONS); null = nothing hidden.
  profile_hidden_sections: string[] | null;
  // Animated profile header background id; null = none.
  profile_background: string | null;
  // Animated avatar frame id; null = none.
  profile_avatar_frame: string | null;
  // What friends never get (sections above have their own list); null = nothing hidden.
  hidden_from_others: HiddenData[] | null;
  // How ratings are shown; visitors see them the way the owner does.
  rating_display: RatingDisplay;
}

export type HiddenData = 'journal' | 'lists' | 'library_value';
export type Visibility = 'everyone' | 'mutual' | 'nobody';
export type TitleLanguage = 'en' | 'de';

export const RATING_DISPLAYS = ['stars', 'points', 'rarity'] as const;
export type RatingDisplay = (typeof RATING_DISPLAYS)[number];

// Only sent for the logged-in user, never for a friend.
export interface OwnSettings extends UserSettings {
  // False: the user does not see their own ratings; others still do.
  show_own_ratings: boolean;
  visible_to: Visibility;
  // Library type filters the user does not use; null = uses all.
  hidden_media_types: Exclude<TypeFilter, 'All'>[] | null;
  fill_end_date: boolean;
  // Names of the user's streaming services; null or [] = show all.
  streaming_services: string[] | null;
  new_entry_status: 'active' | 'planned';
  title_language: TitleLanguage;
  // Reading pace: seconds per page.
  book_page_seconds: number;
  manga_page_seconds: number;
}

// Library type filter options
export const TYPE_FILTERS: TypeFilter[] = [
  'All',
  'Game/DLC',
  'Movie',
  'Series',
  'Anime',
  'Book'
];

// Map a type filter to matching media_type values
export function matchesTypeFilter(mediaType: string, filter: TypeFilter): boolean {
  if (filter === 'All') return true;
  if (filter === 'Game/DLC') return mediaType === 'Game' || mediaType === 'DLC';
  return mediaType === filter;
}

// Unified status labels used when the type filter is All
export const UNIFIED_STATUS_FILTERS = [
  'Active',
  'Finished',
  'Played',
  'Shelved',
  'Dropped',
  'Queue',
  'Wishlist',
] as const;

export type UnifiedStatusFilter = (typeof UNIFIED_STATUS_FILTERS)[number];

const ACTIVE_STATUSES = new Set(['Playing', 'Watching', 'Reading']);
const FINISHED_STATUSES = new Set(['Finished', 'Watched', 'Read']);
const QUEUE_STATUSES = new Set(['Backlog', 'Watchlist']);

// Status options for the library status dropdown, scoped to the active type filter
export function statusesForTypeFilter(filter: TypeFilter): string[] {
  if (filter === 'All') return [...UNIFIED_STATUS_FILTERS];
  if (filter === 'Game/DLC') return STATUSES_BY_TYPE.Game;
  return STATUSES_BY_TYPE[filter];
}

// True when an entry status matches the selected status filter (supports unified All labels)
export function matchesStatusFilter(
  itemStatus: string,
  statusFilter: string | null
): boolean {
  if (!statusFilter) return true;
  if (statusFilter === 'Active') return ACTIVE_STATUSES.has(itemStatus);
  if (statusFilter === 'Finished') return FINISHED_STATUSES.has(itemStatus);
  if (statusFilter === 'Queue') return QUEUE_STATUSES.has(itemStatus);
  return itemStatus === statusFilter;
}

// True when an entry status matches any of the selected status filters; no filters selected = all
export function matchesStatusFilters(itemStatus: string, statusFilters: readonly string[]): boolean {
  return statusFilters.length === 0 || statusFilters.some((filter) => matchesStatusFilter(itemStatus, filter));
}

// A dropped or shelved title can carry an end date, but it was never finished
export function countsAsFinished(status: string): boolean {
  return status !== 'Dropped' && status !== 'Shelved';
}

// Map stored type-specific statuses to a unified section/filter label
// Not finished yet, or not even started.
export function isOngoing(status: string): boolean {
  return ['Active', 'Queue', 'Wishlist'].includes(unifiedStatusLabel(status));
}

export function unifiedStatusLabel(status: string): string {
  if (ACTIVE_STATUSES.has(status)) return 'Active';
  if (FINISHED_STATUSES.has(status)) return 'Finished';
  if (QUEUE_STATUSES.has(status)) return 'Queue';
  return status;
}


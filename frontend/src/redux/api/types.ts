import type { CardSize, SortField, TypeFilter } from '@/types/media';

export interface UserSettingsUpdate {
  default_sort_field?: SortField;
  default_card_size?: CardSize;
  default_type_filter?: TypeFilter;
  library_loaded_statuses?: string[];
  profile_hidden_sections?: string[];
  profile_background?: string;
  profile_avatar_frame?: string;
}

export interface AccountUpdate {
  current_password?: string;
  new_username?: string;
  new_password?: string;
}

export interface AuthUser {
  username: string;
  joined_date: string;
  access_token: string;
  token_type: 'bearer';
}

export interface IgdbGameLookup {
  name: string;
  external_id: string;
  poster_path: string | null;
  first_release_date: number | null;
  platforms: string[];
  franchises: string[];
  genres: string[];
  developers: string[];
  publishers: string[];
}

// TMDB dates are YYYY-MM-DD strings; movie and TV responses carry different fields.
export interface TmdbLookup {
  name: string;
  external_id: string;
  poster_path: string | null;
  genres: string[];
  production_companies: string[];
  release_date?: string | null;
  collection?: string | null;
  directors?: string[];
  runtime?: number | null;
  first_air_date?: string | null;
  last_air_date?: string | null;
  created_by?: string[];
  number_of_seasons?: number | null;
  number_of_episodes?: number | null;
  original_title?: string | null;
  seasons?: TmdbSeasonSummary[];
  total_runtime?: number | null; // Summed episode minutes of all regular seasons.
}

// Regular seasons only (TMDB season 0 "Specials" is excluded); name may be custom, e.g. "Stardust Crusaders".
export interface TmdbSeasonSummary {
  season_number: number;
  name: string;
  poster_path: string | null;
  air_date: string | null;
  episode_count: number | null;
}

export interface TmdbSeasonLookup {
  season_number: number;
  name: string;
  external_id: string;
  poster_path: string | null;
  air_date: string | null;
  last_air_date: string | null;
  episode_count: number;
  total_runtime: number | null;
}

export type TmdbMediaType = 'Movie' | 'Series' | 'Anime';

export interface TmdbSearchResult {
  id: number;
  name: string;
  release_date: string | null;
}

export interface OpenLibraryBookSearchResult {
  id: string;
  name: string;
  first_publish_year: number | null;
}

// first_publish_date is free text from Open Library, e.g. "1937" or "September 21, 1937".
export interface OpenLibraryBookLookup {
  name: string;
  external_id: string;
  poster_path: string | null;
  author_name: string[];
  first_publish_date: string | null;
  subjects: string[];
  publishers: string[];
  series: string[];
}

export interface IgdbGameSearchResult {
  id: number;
  name: string;
  first_release_date: number | null;
}

export interface Friend {
  username: string;
  avatar_path: string | null;
}

export interface FriendEntry {
  username: string;
  avatar_path: string | null;
  status: string;
  rating: number | null;
  finished_at: string | null;
}

// Library check. Severity: "missing" = no details at all, "incomplete" = key details missing,
// "minor" = only extras (or just the id) missing.
export type RepairSeverity = 'missing' | 'incomplete' | 'minor';

export interface LibraryScanItem {
  id: number;
  title: string;
  media_type: string;
  season_number: number | null;
  season_name: string | null;
  poster_path: string | null;
  has_id: boolean;
  severity: RepairSeverity;
  missing_fields: string[];
}

// Detail values a fetch would fill; only fields that are empty on the entry are present.
export type RepairFields = Partial<Record<string, string | number | string[] | null>>;

export interface RepairPreviewItem {
  entry_id: number;
  status: 'ok' | 'nothing_new' | 'no_match' | 'error';
  matched_by: 'id' | 'name' | null;
  match: { name: string; year: number | null; external_id: string } | null;
  external_id: string | null; // New id for entries that had none.
  fills: RepairFields;
  error: string | null;
}

export interface RepairApplyItem {
  entry_id: number;
  external_id: string | null;
  fields: RepairFields;
}

export interface RepairApplyResponse {
  updated: number;
  skipped: { entry_id: number; reason: 'not_found' | 'duplicate_id' | 'nothing_to_fill' }[];
}

// Outside playtime providers; only Steam so far.
export type PlaytimeProvider = 'steam';

// off: never add games; new: games first played after connecting; all: also games played before.
export type AddGamesMode = 'off' | 'new' | 'all';
// off: no journal days; new: only days played after connecting; all: also older last-played days.
export type JournalMode = 'off' | 'new' | 'all';

// Settings → Steam Sync.
export interface SteamSyncSettings {
  require_review: boolean; // Confirm changes in a dialog before they are saved.
  auto_sync: boolean; // Sync when MediaVault opens.
  add_games: AddGamesMode;
  update_status: boolean; // Backlog / Wishlist / Shelved → Playing.
  journal_mode: JournalMode;
  adopt_steam_total: boolean; // First match: take Steam's total if higher.
  min_minutes: number; // New playtime needed before a game is added or moved.
}

export interface LinkedAccount extends SteamSyncSettings {
  provider: PlaytimeProvider;
  account_id: string;
  display_name: string | null;
  linked_at: string;
  last_synced_at: string | null;
  last_sync_error: string | null;
}

// A game as Steam reported it; sent back unchanged when applying a review.
export interface SyncGameSnapshot {
  source_game_id: string;
  title: string;
  minutes: number;
  last_played_at: string | null;
  igdb_id: number | null;
}

export type SyncChangeKind = 'new_game' | 'playtime' | 'unmatched';
export type SyncDecision = 'apply' | 'skip' | 'ignore';

export interface SyncChange extends SyncGameSnapshot {
  kind: SyncChangeKind;
  entry_id: number | null;
  entry_title: string | null;
  poster_path: string | null;
  playtime_before: number;
  playtime_after: number;
  status_before: string | null;
  status_after: string | null;
  journal_day: string | null;
  first_match: boolean;
}

export interface SyncCounts {
  updated: number;
  created: number;
  linked: number;
  skipped: number;
  ignored: number;
  journal_days: number;
  status_changes: number;
  unmatched: string[];
}

export interface PlaytimeSyncResponse {
  applied: boolean; // False: review is on and the changes wait for a decision.
  changes: SyncChange[];
  result: SyncCounts;
  synced_at: string;
}

export interface SyncApplyItem extends SyncGameSnapshot {
  decision: SyncDecision;
}

export interface IgnoredGame {
  source_game_id: string;
  title: string | null;
  entry_id: number | null;
  minutes: number;
}

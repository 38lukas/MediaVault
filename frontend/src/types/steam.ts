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
  has_api_key: boolean; // An own Steam API key is stored; the key itself is never sent back.
}

// Only the settings that changed. api_key: a string sets the user's own key, null removes it.
export type SteamSettingsUpdate = Partial<SteamSyncSettings> & { api_key?: string | null };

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
  session_day: string | null; // Day the gained minutes are added to.
  session_minutes: number;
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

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

// A game the library value leaves out. steam_app_id is only set for "no_price".
export interface UnpricedGame {
  entry_id: number;
  reason: 'no_id' | 'no_steam_page' | 'no_price';
  steam_app_id: number | null;
}

// What an entry is called in the chosen title language. "edited": its current name is the user's own.
export interface TitlePreviewItem {
  entry_id: number;
  status: 'ok' | 'edited' | 'same' | 'error';
  title: string | null;
  season_name: string | null;
}

export type TitleApplyItem = Pick<TitlePreviewItem, 'entry_id' | 'season_name'> & { title: string };

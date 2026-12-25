export interface RestoreOptions {
  file: File;
  dryRun: boolean; // Answers with the same numbers but saves nothing.
  overwrite: boolean;
  restoreSettings: boolean;
  listsOnly: boolean; // Leaves everything in the file but the lists and their titles aside.
}

export interface RestoreResult {
  applied: boolean;
  exported_at: string | null;
  entries: { total: number; added: number; unchanged: number; different: number; overwritten: number };
  // At most 200 rows; entries.different has the full number.
  different: { title: string; season_number: number | null; fields: string[] }[];
  lists: { total: number; added: number; extended: number; unchanged: number; added_items: number; found: number; missing: number };
  favorites: { total: number; added: number; unchanged: number; skipped: number; overwritten: number };
  settings: string[]; // Names of the settings that differ.
  // Parts of the file that cannot be restored; at most 200 rows, problem_count has the full number.
  problems: { kind: 'entry' | 'list' | 'favorite'; name: string; reason: string }[];
  problem_count: number;
}

import type { MediaItem } from '@/types/media';

export interface FinishedCounts {
  total: number;
  game: number;
  dlc: number;
  movie: number;
  series: number;
  anime: number;
  book: number;
}

export interface RatingBucket {
  rating: number;
  count: number;
}

// Rarest last; mirrors backend AchievementRarity.
export const ACHIEVEMENT_RARITIES = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Mythic'] as const;
export type AchievementRarity = (typeof ACHIEVEMENT_RARITIES)[number];

// Mirrors backend AchievementCategory, in display order. Labels: "achievementCategory.<id>".
export const ACHIEVEMENT_CATEGORIES = [
  'collection',
  'completion',
  'time',
  'dedication',
  'critic',
  'explorer',
  'secret',
  'hidden',
  'seasons',
] as const;
export type AchievementCategory = (typeof ACHIEVEMENT_CATEGORIES)[number];

export interface AchievementTier {
  threshold: number;
  rarity: AchievementRarity;
  unlocked: boolean;
  unlocked_at: string | null; // YYYY-MM-DD, when known.
}

// One achievement track with rising tiers; texts and icons come from the frontend catalog by kind.
export interface Achievement {
  id: string;
  kind: string;
  category: AchievementCategory;
  value: number;
  tiers: AchievementTier[];
  secret: boolean;
  masked?: boolean; // Friend view: a secret the viewer hasn't found; show only its hint.
  year: number | null; // Seasonal tracks only.
  stars: number; // Endless tracks: repeats past the last tier.
  star_step: number | null;
}

export const XP_SOURCES = ['finished', 'journal', 'tiers', 'stars'] as const;
export type XpSource = (typeof XP_SOURCES)[number];

export interface AchievementSummary {
  level: number;
  points: number; // Total XP.
  // XP per source: finished titles, journal days, unlocked tiers, bonus stars.
  xp_sources: Record<XpSource, number>;
  level_start: number;
  level_end: number;
  unlocked: number;
  total: number;
  stars: number;
  rarity_counts: Record<string, number>;
}

export const FAVORITE_CATEGORIES = ['All', 'Game', 'Movie', 'Series', 'Anime', 'Book'] as const;
export type FavoriteCategory = (typeof FAVORITE_CATEGORIES)[number];

export interface FavoriteSlot {
  slot: number;
  title: string | null;
  media_type: string | null;
  external_id: string | null;
  poster_path: string | null;
  is_number_one: boolean;
}

export interface FavoriteGroup {
  category: FavoriteCategory;
  slots: FavoriteSlot[];
}

// Headline numbers under the profile name.
// What the user's games cost on Steam without a discount.
export interface LibraryValue {
  cents: number;
  priced: number; // Games with a price.
  games: number;
}

export interface ProfileHighlights {
  joined_date: string | null; // YYYY-MM-DD
  active_days: number;
  current_streak: number;
  longest_streak: number;
  playtime_minutes: number;
  consumed: ConsumedMinutes;
}

// Lifetime minutes per type (games include DLC); books by their pages and the owner's reading pace.
export interface ConsumedMinutes {
  total: number;
  game: number;
  movie: number;
  series: number;
  anime: number;
  book: number;
}

export interface ProfileStats {
  finished: FinishedCounts;
  finished_this_year: FinishedCounts;
  finished_year: number;
  finished_by_year?: Record<string, FinishedCounts>; // Years with finishes; missing on an older backend.
  rating_distribution: RatingBucket[];
  unrated_count: number;
  recent_activity: MediaItem[];
  achievements: Achievement[];
  achievement_summary: AchievementSummary | null; // Null when a friend hides achievements.
  favorites: FavoriteGroup[];
  highlights: ProfileHighlights;
  // Entry count per stored status; merged into library groups with unifiedStatusLabel.
  status_counts: Record<string, number>;
  // Elements the profile's owner hid in their settings (ids from PROFILE_SECTIONS).
  hidden_sections: string[];
  // Owner's animated header background id (PROFILE_BACKGROUNDS), or null for none.
  profile_background: string | null;
  // Owner's animated avatar frame id (AVATAR_FRAMES), or null for none.
  profile_avatar_frame: string | null;
}

// Profile page elements the user can hide in the settings (ids must match the backend ProfileSection).
export const PROFILE_SECTIONS = [
  'avatar',
  'rating',
  'achievements',
  'finished_all_time',
  'finished_year',
  'favorites',
  'recent_activity',
  'replay', // The year recap; stored id, keeps its old name.
  'statuses',
] as const;

export type ProfileSectionId = (typeof PROFILE_SECTIONS)[number];

// One visibility switch per entry, in display order. The profile shows both finished counts in one row,
// so they share a switch: it is off only while both ids are hidden.
export const PROFILE_SECTION_SWITCHES = PROFILE_SECTIONS.filter((id) => id !== 'finished_year').map(
  (id): ProfileSectionId[] => (id === 'finished_all_time' ? [id, 'finished_year'] : [id]),
);

// Animated profile header backgrounds (ids must match the backend ProfileBackground). Labels: "profileBackground.<id>".
export const PROFILE_BACKGROUNDS = ['none', 'forest', 'aurora', 'city', 'ocean', 'ice'] as const;

export type ProfileBackgroundId = (typeof PROFILE_BACKGROUNDS)[number];

// Animated avatar frames, themed like the backgrounds (ids must match the backend AvatarFrame).
// Labels: "avatarFrame.<id>".
export const AVATAR_FRAMES = ['none', 'forest', 'aurora', 'city', 'ocean', 'ice'] as const;

export type AvatarFrameId = (typeof AVATAR_FRAMES)[number];

// Statistics page (GET /profile/all-stats?type=), mirrors backend LibraryStatsResponse. Empty fields are left out.
export type StatUnit =
  | 'count' | 'decimal' | 'percent' | 'minutes' | 'days' | 'months' | 'years' | 'year' | 'date' | 'stars'
  | 'stars_exact' | 'cents';

export type StatNames =
  | 'entry' | 'text' | 'type' | 'status' | 'year' | 'decade' | 'month' | 'year_month' | 'weekday' | 'rating'
  | 'gap' | 'rarity' | 'xp';

export interface StatFigure {
  key: string;
  unit: StatUnit;
  value?: number; // Missing for a plain date.
  name?: string; // What the number belongs to.
  entry_id?: number; // Set when name is a title of the library.
  start?: string;
  end?: string;
  // Set when the number covers only part of the titles.
  covered?: number;
  total?: number;
}

export interface StatRow {
  name: string;
  entry_id?: number;
  values: (number | null)[]; // One per column.
}

export interface StatTable {
  key: string;
  names: StatNames;
  columns: { key: string; unit: StatUnit }[];
  rows: StatRow[];
  size: number; // Rows before the list was cut.
  covered?: number;
  total?: number;
}

export interface StatSection {
  id: string;
  figures: StatFigure[];
  tables: StatTable[];
}

export interface LibraryStats {
  sections: StatSection[];
  show_library_value: boolean;
}

// Yearly recap (GET /profile/recap?year=), mirrors backend YearRecapResponse.
export interface RecapCount {
  name: string;
  count: number;
}

export interface RecapCountGroup {
  label: string;
  items: RecapCount[];
}

export interface RecapMonth {
  month: number; // 1-12
  logs: number; // Entry-days logged in the month.
  entries: number;
  finished: number;
}

export interface YearRecap {
  year: number;
  available_years: number[]; // Finished years only (the running year is locked), newest first.
  active_total: number;
  active_by_type: FinishedCounts;
  finished: FinishedCounts;
  started_count: number;
  logged_days: number;
  total_logs: number;
  months: RecapMonth[];
  busiest_month: number | null;
  months_elapsed: number;
  average_finished_per_month: number;
  average_active_per_month: number;
  weekdays: number[]; // Monday first.
  busiest_day: { date: string; logs: number; titles: string[] } | null;
  longest_streak: { days: number; start: string; end: string } | null;
  genres: RecapCountGroup[];
  creators: RecapCountGroup[];
  average_rating: number | null; // 1-10 scale.
  rated_count: number;
  top_rated: MediaItem[];
  most_logged: { entry: MediaItem; days: number }[];
  first_log: { entry: MediaItem; date: string } | null;
  last_log: { entry: MediaItem; date: string } | null;
  rewatch_days: number;
  playtime_minutes: number;
  movie_minutes: number;
  series_minutes: number;
  anime_minutes: number;
  book_minutes: number;
  previous_year: RecapComparison | null; // Only when the previous year had activity.
  eras: RecapEras | null;
  friends: RecapFriend[]; // Own recap only; empty in friend view.
  covers?: string[]; // Unique cover URLs of the year's titles, most logged first.
  // Per-day journal stats; null before 2027 or without data.
  gaming?: {
    minutes: number;
    play_days: number;
    average_minutes_per_day: number;
    top: { entry: MediaItem; minutes: number }[];
  } | null;
  watching?: {
    episodes: number;
    watch_days: number;
    average_episodes_per_day: number;
    top: { entry: MediaItem; episodes: number }[];
  } | null;
  longest_play_day?: RecapRecordDay | null; // amount = minutes
  biggest_episode_day?: RecapRecordDay | null; // amount = episodes
  tempo?: { fastest: RecapSpan; longest: RecapSpan } | null; // Quickest and slowest finish; movies excluded.
  // Achievement tiers unlocked in the year; friend view leaves out secrets the viewer has not found.
  achievements?: {
    count: number;
    rarity_counts: Partial<Record<AchievementRarity, number>>;
    rarest: RecapAchievementTier[]; // Up to three, rarest first.
  } | null;
}

export interface RecapSpan {
  entry: MediaItem;
  days: number; // Start and finish day included.
  start: string;
  end: string;
}

export interface RecapAchievementTier {
  id: string;
  kind: string;
  category: AchievementCategory;
  year: number | null;
  tier: number; // Index of the tier in its track.
  threshold: number;
  rarity: AchievementRarity;
  unlocked_at: string;
}

export interface RecapRecordDay {
  date: string;
  amount: number;
  titles: string[];
}

export interface RecapComparison {
  year: number;
  active_total: number;
  finished_total: number;
  logged_days: number;
  total_logs: number;
}

export interface RecapEras {
  dated_count: number; // Logged titles with a known release year.
  new_count: number; // Released in the recap year (or later).
  average_year: number;
  oldest: { entry: MediaItem; release_year: number };
  decades: RecapCount[]; // "1990s" etc., most titles first.
}

export interface RecapFriend {
  username: string;
  shared_count: number;
  titles: MediaItem[]; // The user's own entries, most logged first.
}

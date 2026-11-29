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

export type AchievementRarity = 'Bronze' | 'Silver' | 'Gold' | 'Platinum';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  rarity: AchievementRarity;
  image: string | null;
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
export interface ProfileHighlights {
  joined_date: string | null; // YYYY-MM-DD
  active_days: number;
  current_streak: number;
  longest_streak: number;
  playtime_minutes: number;
  consumed: ConsumedMinutes;
}

// Lifetime minutes per type (games include DLC); books have no length data.
export interface ConsumedMinutes {
  total: number;
  game: number;
  movie: number;
  series: number;
  anime: number;
}

export interface ProfileStats {
  finished: FinishedCounts;
  finished_this_year: FinishedCounts;
  finished_year: number;
  rating_distribution: RatingBucket[];
  unrated_count: number;
  recent_activity: MediaItem[];
  achievements: Achievement[];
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
// Labels: "profileSection.<id>" messages.
export const PROFILE_SECTIONS = [
  'avatar',
  'rating',
  'achievements',
  'finished_all_time',
  'finished_year',
  'favorites',
  'recent_activity',
  'replay',
  'statuses',
] as const;

export type ProfileSectionId = (typeof PROFILE_SECTIONS)[number];

// Animated profile header backgrounds (ids must match the backend ProfileBackground). Labels: "profileBackground.<id>".
export const PROFILE_BACKGROUNDS = ['none', 'forest', 'aurora', 'city', 'ocean'] as const;

export type ProfileBackgroundId = (typeof PROFILE_BACKGROUNDS)[number];

// Animated avatar frames, themed like the backgrounds (ids must match the backend AvatarFrame).
// Labels: "avatarFrame.<id>".
export const AVATAR_FRAMES = ['none', 'forest', 'aurora', 'city', 'ocean'] as const;

export type AvatarFrameId = (typeof AVATAR_FRAMES)[number];

// Yearly replay (GET /profile/replay?year=), mirrors backend YearReplayResponse.
export interface ReplayCount {
  name: string;
  count: number;
}

export interface ReplayCountGroup {
  label: string;
  items: ReplayCount[];
}

export interface ReplayMonth {
  month: number; // 1-12
  logs: number; // Entry-days logged in the month.
  entries: number;
  finished: number;
}

export interface YearReplay {
  year: number;
  available_years: number[]; // Finished years only (the running year is locked), newest first.
  active_total: number;
  active_by_type: FinishedCounts;
  finished: FinishedCounts;
  started_count: number;
  logged_days: number;
  total_logs: number;
  months: ReplayMonth[];
  busiest_month: number | null;
  months_elapsed: number;
  average_finished_per_month: number;
  average_active_per_month: number;
  weekdays: number[]; // Monday first.
  busiest_day: { date: string; logs: number; titles: string[] } | null;
  longest_streak: { days: number; start: string; end: string } | null;
  genres: ReplayCountGroup[];
  creators: ReplayCountGroup[];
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
  previous_year: ReplayComparison | null; // Only when the previous year had activity.
  eras: ReplayEras | null;
  friends: ReplayFriend[]; // Own replay only; empty in friend view.
}

export interface ReplayComparison {
  year: number;
  active_total: number;
  finished_total: number;
  logged_days: number;
  total_logs: number;
}

export interface ReplayEras {
  dated_count: number; // Logged titles with a known release year.
  new_count: number; // Released in the replay year (or later).
  average_year: number;
  oldest: { entry: MediaItem; release_year: number };
  decades: ReplayCount[]; // "1990s" etc., most titles first.
}

export interface ReplayFriend {
  username: string;
  shared_count: number;
  titles: MediaItem[]; // The user's own entries, most logged first.
}

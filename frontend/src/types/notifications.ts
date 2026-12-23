import type { MediaType } from '@/types/media';

export interface AppNotification {
  id: number;
  kind: 'release' | 'season';
  entry_id: number;
  title: string;
  media_type: MediaType;
  poster_path: string | null;
  season_number: number | null;
  // "YYYY-MM-DD", the day it came out.
  event_date: string;
  read: boolean;
}

export interface NotificationList {
  items: AppNotification[];
  unread: number;
  // The server has just started looking for news.
  checking: boolean;
}

export interface NotificationSettings {
  releases: boolean;
  seasons: boolean;
}

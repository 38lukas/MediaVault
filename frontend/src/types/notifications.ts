import type { MediaType } from '@/types/media';

export interface AppNotification {
  id: number;
  kind: 'release' | 'season' | 'sale';
  entry_id: number;
  title: string;
  media_type: MediaType;
  poster_path: string | null;
  season_number: number | null;
  // "YYYY-MM-DD", the day it came out or the sale was found.
  event_date: string;
  // Only for sales; the price is in euro cents.
  discount_percent: number | null;
  price_cents: number | null;
  steam_app_id: number | null;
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
  sales: boolean;
  // Percent.
  min_discount: number;
}

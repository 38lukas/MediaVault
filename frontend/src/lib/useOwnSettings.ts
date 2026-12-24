import { useGetOwnSettingsQuery } from '@/redux/api';
import { useAppSelector } from '@/redux/hooks';
import type { OwnSettings } from '@/types/media';

type Preferences = Pick<
  OwnSettings,
  | 'hidden_media_types'
  | 'fill_end_date'
  | 'streaming_services'
  | 'new_entry_status'
  | 'title_language'
  | 'rating_display'
  | 'book_page_seconds'
  | 'manga_page_seconds'
>;

// The server's defaults, used until the settings are loaded.
const DEFAULTS: Preferences = {
  hidden_media_types: null,
  fill_end_date: true,
  streaming_services: null,
  new_entry_status: 'active',
  title_language: 'en',
  rating_display: 'stars',
  book_page_seconds: 90,
  manga_page_seconds: 15,
};

// The logged-in user's own preferences, also while a friend's library is open.
export function useOwnSettings(): Preferences {
  const username = useAppSelector((state) => state.auth.username);
  const { data } = useGetOwnSettingsQuery(undefined, { skip: !username });
  return data ?? DEFAULTS;
}

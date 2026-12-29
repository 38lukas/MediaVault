import type { CardSize, OwnSettings, SortField, TypeFilter } from '@/types/media';

type PrivacyAndDisplay = Pick<
  OwnSettings,
  | 'visible_to'
  | 'hidden_from_others'
  | 'hidden_media_types'
  | 'fill_end_date'
  | 'streaming_services'
  | 'new_entry_status'
  | 'title_language'
  | 'rating_display'
  | 'show_own_ratings'
  | 'book_page_seconds'
  | 'manga_page_seconds'
>;

export interface UserSettingsUpdate extends Partial<PrivacyAndDisplay> {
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

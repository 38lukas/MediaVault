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

import type {
  AchievementRarity,
  FavoriteCategory,
  FavoriteGroup,
  LibraryValue,
  ProfileStats,
  YearRecap,
} from '@/types/profile';
import { mediaApi } from './baseApi';

export interface FavoriteSlotUpdate {
  slot: number;
  category: FavoriteCategory;
  title: string | null;
  media_type: string | null;
  external_id: string | null;
  poster_path: string | null;
  is_number_one: boolean;
}

// Result of reporting an easter egg; new is false when it was already unlocked.
export interface SecretUnlock {
  id: string;
  new: boolean;
  rarity: AchievementRarity;
}

// Profile stats endpoint.
export const profileEndpoints = mediaApi.injectEndpoints({
  endpoints: (builder) => ({
    getProfileStats: builder.query<ProfileStats, void>({
      query: () => '/profile/stats',
      providesTags: ['ProfileStats'],
    }),
    getLibraryValue: builder.query<LibraryValue, void>({
      query: () => '/profile/library-value',
      providesTags: ['ProfileStats'],
    }),
    // Own tag, so favorite edits don't refetch it; entry changes invalidate it.
    getYearRecap: builder.query<YearRecap, number>({
      query: (year) => ({ url: '/profile/recap', params: { year } }),
      providesTags: ['YearRecap'],
    }),
    updateFavoriteSlot: builder.mutation<FavoriteGroup[], FavoriteSlotUpdate>({
      query: ({ slot, ...body }) => ({
        url: `/profile/favorites/${slot}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['ProfileStats'],
    }),
    // Easter egg found in the app; refetches the stats only when it is new.
    unlockSecret: builder.mutation<SecretUnlock, string>({
      query: (id) => ({ url: `/profile/secrets/${encodeURIComponent(id)}`, method: 'POST' }),
      invalidatesTags: (result) => (result?.new ? ['ProfileStats'] : []),
    }),
  }),
});

export const {
  useGetLibraryValueQuery,
  useGetProfileStatsQuery,
  useGetYearRecapQuery,
  useUpdateFavoriteSlotMutation,
  useUnlockSecretMutation,
} = profileEndpoints;

import type { FavoriteCategory, FavoriteGroup, ProfileStats, YearReplay } from '@/types/profile';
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

// Profile stats endpoint.
export const profileEndpoints = mediaApi.injectEndpoints({
  endpoints: (builder) => ({
    getProfileStats: builder.query<ProfileStats, void>({
      query: () => '/profile/stats',
      providesTags: ['ProfileStats'],
    }),
    // Own tag, so favorite edits don't refetch it; entry changes invalidate it.
    getYearReplay: builder.query<YearReplay, number>({
      query: (year) => ({ url: '/profile/replay', params: { year } }),
      providesTags: ['YearReplay'],
    }),
    updateFavoriteSlot: builder.mutation<FavoriteGroup[], FavoriteSlotUpdate>({
      query: ({ slot, ...body }) => ({
        url: `/profile/favorites/${slot}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['ProfileStats'],
    }),
  }),
});

export const { useGetProfileStatsQuery, useGetYearReplayQuery, useUpdateFavoriteSlotMutation } =
  profileEndpoints;

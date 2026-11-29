import type { MediaEntryPayload, MediaItem } from '@/types/media';
import { mediaApi } from './baseApi';

// Media library CRUD endpoints.
export const entriesEndpoints = mediaApi.injectEndpoints({
  endpoints: (builder) => ({
    getMediaEntries: builder.query<MediaItem[], void>({
      query: () => '/entries',
      transformResponse: (response: MediaItem[]) =>
        [...response].sort((a, b) => b.id - a.id),
      providesTags: ['MediaEntries'],
    }),

    createMediaEntry: builder.mutation<MediaItem, MediaEntryPayload>({
      query: (body) => ({ url: '/entries', method: 'POST', body }),
      invalidatesTags: ['MediaEntries', 'MediaLists', 'ProfileStats', 'YearRecap'],
    }),

    // expectedUpdatedAt: the entry's updated_at when the form was opened; a newer save (e.g. a Steam
    // sync) makes the server answer 412 instead of overwriting it. Omit it to overwrite on purpose.
    updateMediaEntry: builder.mutation<
      MediaItem,
      { id: number; body: MediaEntryPayload; expectedUpdatedAt?: string | null }
    >({
      query: ({ id, body, expectedUpdatedAt }) => ({
        url: `/entries/${id}`,
        method: 'PUT',
        body: expectedUpdatedAt ? { ...body, expected_updated_at: expectedUpdatedAt } : body,
      }),
      invalidatesTags: ['MediaEntries', 'MediaLists', 'ProfileStats', 'YearRecap'],
    }),

    deleteMediaEntry: builder.mutation<void, number>({
      query: (id) => ({ url: `/entries/${id}`, method: 'DELETE' }),
      invalidatesTags: ['MediaEntries', 'MediaLists', 'ProfileStats', 'YearRecap'],
    }),
  }),
});

export const {
  useGetMediaEntriesQuery,
  useCreateMediaEntryMutation,
  useUpdateMediaEntryMutation,
  useDeleteMediaEntryMutation,
} = entriesEndpoints;

import type { MediaEntryPayload, MediaItem } from '@/types/media';
import { mediaApi } from './baseApi';

// Writes the server's answer into the cached library, so one save doesn't reload every entry.
const patchEntries = (recipe: (draft: MediaItem[]) => void | MediaItem[]) =>
  entriesEndpoints.util.updateQueryData('getMediaEntries', undefined, recipe);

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
      async onQueryStarted(_body, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(patchEntries((draft) => void draft.unshift(data))); // Newest id first.
        } catch {
          // A failed create leaves the library unchanged.
        }
      },
      invalidatesTags: ['MediaLists', 'ProfileStats', 'YearRecap', 'Streaming'],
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
      async onQueryStarted({ id }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(
            patchEntries((draft) => {
              const index = draft.findIndex((entry) => entry.id === id);
              if (index >= 0) draft[index] = data;
            }),
          );
        } catch {
          // A failed update leaves the library unchanged.
        }
      },
      invalidatesTags: ['MediaLists', 'ProfileStats', 'YearRecap'],
    }),

    deleteMediaEntry: builder.mutation<void, number>({
      query: (id) => ({ url: `/entries/${id}`, method: 'DELETE' }),
      async onQueryStarted(id, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(patchEntries((draft) => draft.filter((entry) => entry.id !== id)));
        } catch {
          // A failed delete leaves the library unchanged.
        }
      },
      invalidatesTags: ['MediaLists', 'ProfileStats', 'YearRecap'],
    }),
  }),
});

export const {
  useGetMediaEntriesQuery,
  useLazyGetMediaEntriesQuery,
  useCreateMediaEntryMutation,
  useUpdateMediaEntryMutation,
  useDeleteMediaEntryMutation,
} = entriesEndpoints;

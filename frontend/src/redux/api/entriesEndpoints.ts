import type { DeletedEntry, MediaEntryPayload, MediaItem } from '@/types/media';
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
        url: '/entries', // No id here: browsers ask for permission once per address.
        method: 'PUT',
        body: { ...body, id, expected_updated_at: expectedUpdatedAt ?? null },
      }),
      async onQueryStarted({ id }, { dispatch, getState, queryFulfilled }) {
        const before = entriesEndpoints.endpoints.getMediaEntries
          .select()(getState())
          .data?.find((entry) => entry.id === id);
        try {
          const { data } = await queryFulfilled;
          // The streaming data belongs to the title's id.
          if (before && (before.external_id !== data.external_id || before.media_type !== data.media_type)) {
            dispatch(mediaApi.util.invalidateTags(['Streaming']));
          }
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
      invalidatesTags: ['MediaLists', 'ProfileStats', 'YearRecap', 'Notifications', 'DeletedEntries', 'SteamIgnored'],
    }),

    getDeletedEntries: builder.query<DeletedEntry[], void>({
      query: () => '/entries/deleted',
      providesTags: ['DeletedEntries'],
    }),

    restoreMediaEntry: builder.mutation<MediaItem, number>({
      query: (id) => ({ url: `/entries/deleted/${id}/restore`, method: 'POST' }),
      async onQueryStarted(id, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(patchEntries((draft) => void draft.unshift(data))); // Newest id first.
          dispatch(
            entriesEndpoints.util.updateQueryData('getDeletedEntries', undefined, (draft) =>
              draft.filter((entry) => entry.id !== id),
            ),
          );
        } catch {
          // A failed restore leaves the library unchanged.
        }
      },
      // Also after an error: another tab may have restored it.
      invalidatesTags: ['MediaLists', 'ProfileStats', 'YearRecap', 'Streaming', 'DeletedEntries', 'SteamIgnored'],
    }),
  }),
});

export const {
  useGetMediaEntriesQuery,
  useLazyGetMediaEntriesQuery,
  useCreateMediaEntryMutation,
  useUpdateMediaEntryMutation,
  useDeleteMediaEntryMutation,
  useGetDeletedEntriesQuery,
  useRestoreMediaEntryMutation,
} = entriesEndpoints;

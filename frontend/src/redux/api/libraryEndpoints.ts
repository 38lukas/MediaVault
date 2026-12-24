import { LONG_TIMEOUT_MS, mediaApi } from './baseApi';
import type {
  LibraryScanItem,
  RepairApplyItem,
  RepairApplyResponse,
  RepairPreviewItem,
  TitleApplyItem,
  TitlePreviewItem,
  UnpricedGame,
} from '@/types/libraryCheck';
import type { LibraryStreaming, StreamingInfo } from '@/types/streaming';

// Library check (find entries with missing details, preview fetched details, fill empty fields) and streaming services.
export const libraryEndpoints = mediaApi.injectEndpoints({
  endpoints: (builder) => ({
    getLibraryStreaming: builder.query<LibraryStreaming, void>({
      query: () => '/library/streaming',
      providesTags: ['Streaming'],
    }),

    // Takes a streamingKey() like "movie_603".
    getTitleStreaming: builder.query<StreamingInfo, string>({
      query: (key) => `/library/streaming/${key.replace('_', '/')}`,
    }),

    scanLibrary: builder.query<LibraryScanItem[], void>({
      query: () => '/library/scan',
      providesTags: ['LibraryScan'],
    }),

    // Changes together with the library value on the profile.
    getUnpricedGames: builder.query<UnpricedGame[], void>({
      query: () => ({ url: '/library/unpriced', timeout: LONG_TIMEOUT_MS }),
      providesTags: ['ProfileStats'],
    }),

    // Max 10 ids per call; saves nothing.
    previewLibraryRepair: builder.mutation<RepairPreviewItem[], number[]>({
      query: (entryIds) => ({
        url: '/library/repair/preview',
        method: 'POST',
        body: { entry_ids: entryIds },
        timeout: LONG_TIMEOUT_MS,
      }),
    }),

    applyLibraryRepair: builder.mutation<RepairApplyResponse, RepairApplyItem[]>({
      query: (items) => ({ url: '/library/repair/apply', method: 'POST', body: { items }, timeout: LONG_TIMEOUT_MS }),
      invalidatesTags: ['MediaEntries', 'MediaLists', 'ProfileStats', 'YearRecap', 'LibraryScan', 'Streaming'],
    }),

    // Max 10 ids per call; saves nothing.
    previewTitles: builder.mutation<TitlePreviewItem[], number[]>({
      query: (entryIds) => ({
        url: '/library/titles/preview',
        method: 'POST',
        body: { entry_ids: entryIds },
        timeout: LONG_TIMEOUT_MS,
      }),
    }),

    applyTitles: builder.mutation<{ updated: number }, TitleApplyItem[]>({
      query: (items) => ({ url: '/library/titles/apply', method: 'POST', body: { items }, timeout: LONG_TIMEOUT_MS }),
      invalidatesTags: ['MediaEntries', 'MediaLists', 'ProfileStats', 'YearRecap', 'LibraryScan', 'Notifications'],
    }),
  }),
});

export const {
  useGetLibraryStreamingQuery,
  useGetTitleStreamingQuery,
  useScanLibraryQuery,
  useGetUnpricedGamesQuery,
  usePreviewLibraryRepairMutation,
  useApplyLibraryRepairMutation,
  usePreviewTitlesMutation,
  useApplyTitlesMutation,
} = libraryEndpoints;

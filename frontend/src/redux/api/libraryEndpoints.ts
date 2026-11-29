import { mediaApi } from './baseApi';
import type {
  LibraryScanItem,
  RepairApplyItem,
  RepairApplyResponse,
  RepairPreviewItem,
} from '@/types/libraryCheck';

// Library check: find entries with missing details, preview fetched details and fill empty fields.
export const libraryEndpoints = mediaApi.injectEndpoints({
  endpoints: (builder) => ({
    scanLibrary: builder.query<LibraryScanItem[], void>({
      query: () => '/library/scan',
      providesTags: ['LibraryScan'],
    }),

    // Max 10 ids per call; saves nothing.
    previewLibraryRepair: builder.mutation<RepairPreviewItem[], number[]>({
      query: (entryIds) => ({
        url: '/library/repair/preview',
        method: 'POST',
        body: { entry_ids: entryIds },
      }),
    }),

    applyLibraryRepair: builder.mutation<RepairApplyResponse, RepairApplyItem[]>({
      query: (items) => ({ url: '/library/repair/apply', method: 'POST', body: { items } }),
      invalidatesTags: ['MediaEntries', 'MediaLists', 'ProfileStats', 'YearRecap', 'LibraryScan'],
    }),
  }),
});

export const {
  useScanLibraryQuery,
  usePreviewLibraryRepairMutation,
  useApplyLibraryRepairMutation,
} = libraryEndpoints;

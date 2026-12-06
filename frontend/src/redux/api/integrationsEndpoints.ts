import { mediaApi } from './baseApi';
import type {
  IgnoredGame,
  LinkedAccount,
  PlaytimeSyncResponse,
  SteamSyncSettings,
  SyncApplyItem,
  SyncCounts,
} from '@/types/steam';

// Everything a saved playtime change can affect.
const LIBRARY_TAGS = ['MediaEntries', 'MediaLists', 'ProfileStats', 'YearRecap', 'LibraryScan'] as const;

// Minutes east of UTC, so the backend puts Steam sessions on the user's local day.
const utcOffsetMinutes = () => -new Date().getTimezoneOffset();

function changedSomething(counts: SyncCounts): boolean {
  return counts.updated + counts.created + counts.linked > 0;
}

// Linked playtime accounts (Steam), sync settings, review and ignore list.
export const integrationsEndpoints = mediaApi.injectEndpoints({
  endpoints: (builder) => ({
    getLinkedAccounts: builder.query<LinkedAccount[], void>({
      query: () => '/integrations',
      providesTags: ['LinkedAccounts'],
    }),

    // profile: Steam profile URL, SteamID64 or custom URL name.
    linkSteam: builder.mutation<LinkedAccount, string>({
      query: (profile) => ({ url: '/integrations/steam', method: 'PUT', body: { profile } }),
      invalidatesTags: ['LinkedAccounts', 'SteamIgnored'],
    }),

    updateSteamSettings: builder.mutation<LinkedAccount, Partial<SteamSyncSettings>>({
      query: (body) => ({ url: '/integrations/steam/settings', method: 'PATCH', body }),
      invalidatesTags: ['LinkedAccounts'],
    }),

    unlinkSteam: builder.mutation<void, void>({
      query: () => ({ url: '/integrations/steam', method: 'DELETE' }),
      invalidatesTags: ['LinkedAccounts', 'SteamIgnored'],
    }),

    // With review on, nothing reaches the library until applySteamReview.
    syncSteam: builder.mutation<PlaytimeSyncResponse, void>({
      query: () => ({
        url: '/integrations/steam/sync',
        method: 'POST',
        params: { utc_offset_minutes: utcOffsetMinutes() },
      }),
      invalidatesTags: (response) =>
        response && changedSomething(response.result)
          ? ['LinkedAccounts', 'SteamIgnored', ...LIBRARY_TAGS]
          : ['LinkedAccounts'],
    }),

    applySteamReview: builder.mutation<SyncCounts, SyncApplyItem[]>({
      query: (items) => ({
        url: '/integrations/steam/sync/apply',
        method: 'POST',
        body: { items, utc_offset_minutes: utcOffsetMinutes() },
      }),
      invalidatesTags: ['LinkedAccounts', 'SteamIgnored', ...LIBRARY_TAGS],
    }),

    getSteamIgnored: builder.query<IgnoredGame[], void>({
      query: () => '/integrations/steam/ignored',
      providesTags: ['SteamIgnored'],
    }),

    unignoreSteamGame: builder.mutation<void, string>({
      query: (sourceGameId) => ({
        url: `/integrations/steam/ignored/${encodeURIComponent(sourceGameId)}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['SteamIgnored'],
    }),
  }),
});

export const {
  useGetLinkedAccountsQuery,
  useLinkSteamMutation,
  useUpdateSteamSettingsMutation,
  useUnlinkSteamMutation,
  useSyncSteamMutation,
  useApplySteamReviewMutation,
  useGetSteamIgnoredQuery,
  useUnignoreSteamGameMutation,
} = integrationsEndpoints;

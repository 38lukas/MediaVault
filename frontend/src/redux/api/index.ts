import './authEndpoints';
import './userEndpoints';
import './entriesEndpoints';
import './profileEndpoints';
import './friendsEndpoints';
import './listsEndpoints';
import './coversEndpoints';
import './libraryEndpoints';
import './integrationsEndpoints';

export { mediaApi, resolveApiBaseUrl } from './baseApi';
export type { MediaEntryPayload } from '@/types/media';
export type {
  AccountUpdate,
  AddGamesMode,
  AuthUser,
  Friend,
  FriendEntry,
  IgnoredGame,
  JournalMode,
  IgdbGameLookup,
  IgdbGameSearchResult,
  LibraryScanItem,
  LinkedAccount,
  OpenLibraryBookLookup,
  OpenLibraryBookSearchResult,
  PlaytimeProvider,
  PlaytimeSyncResponse,
  RepairApplyItem,
  RepairApplyResponse,
  RepairFields,
  RepairPreviewItem,
  RepairSeverity,
  SteamSyncSettings,
  SyncApplyItem,
  SyncChange,
  SyncChangeKind,
  SyncCounts,
  SyncDecision,
  TmdbLookup,
  TmdbMediaType,
  TmdbSearchResult,
  TmdbSeasonLookup,
  TmdbSeasonSummary,
  UserSettingsUpdate,
} from './types';

export {
  useLoginMutation,
  useRegisterMutation,
  useUpdateAccountMutation,
} from './authEndpoints';

export {
  useGetUserSettingsQuery,
  useUpdateUserSettingsMutation,
  useUploadAvatarMutation,
} from './userEndpoints';

export {
  useGetMediaEntriesQuery,
  useCreateMediaEntryMutation,
  useUpdateMediaEntryMutation,
  useDeleteMediaEntryMutation,
} from './entriesEndpoints';

export {
  useGetProfileStatsQuery,
  useGetYearRecapQuery,
  useUpdateFavoriteSlotMutation,
  useUnlockSecretMutation,
} from './profileEndpoints';

export {
  useGetFriendsQuery,
  useGetFriendEntriesQuery,
  useAddFriendMutation,
  useRemoveFriendMutation,
} from './friendsEndpoints';

export {
  useGetMediaListsQuery,
  useCreateMediaListMutation,
  useUpdateMediaListMutation,
  useDeleteMediaListMutation,
  useAddMediaListItemMutation,
  useRemoveMediaListItemMutation,
  useReorderMediaListMutation,
} from './listsEndpoints';

export {
  useLazyFetchIgdbCoverQuery,
  useLazySearchIgdbGamesQuery,
  useLazyFetchIgdbGameQuery,
  useLazyFetchTmdbCoverQuery,
  useLazySearchTmdbTitlesQuery,
  useLazyFetchTmdbTitleQuery,
  useFetchTmdbTitleQuery,
  useLazyFetchTmdbSeasonQuery,
  useLazyFetchOpenLibraryCoverQuery,
  useLazySearchOpenLibraryBooksQuery,
  useLazyFetchOpenLibraryBookQuery,
} from './coversEndpoints';

export {
  useScanLibraryQuery,
  usePreviewLibraryRepairMutation,
  useApplyLibraryRepairMutation,
} from './libraryEndpoints';

export {
  useGetLinkedAccountsQuery,
  useLinkSteamMutation,
  useUnlinkSteamMutation,
  useUpdateSteamSettingsMutation,
  useSyncSteamMutation,
  useApplySteamReviewMutation,
  useGetSteamIgnoredQuery,
  useUnignoreSteamGameMutation,
} from './integrationsEndpoints';

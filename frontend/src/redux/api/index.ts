import './authEndpoints';
import './userEndpoints';
import './entriesEndpoints';
import './profileEndpoints';
import './friendsEndpoints';
import './listsEndpoints';
import './coversEndpoints';
import './libraryEndpoints';
import './integrationsEndpoints';
import './notificationsEndpoints';

export { mediaApi, resolveApiBaseUrl } from './baseApi';
export type { MediaEntryPayload } from '@/types/media';
export type { Follower, Friend, FriendEntry } from '@/types/friends';
export type {
  LibraryScanItem,
  RepairApplyItem,
  RepairApplyResponse,
  RepairFields,
  RepairPreviewItem,
  TitlePreviewItem,
  RepairSeverity,
} from '@/types/libraryCheck';
export type {
  IgdbGameLookup,
  IgdbGameSearchResult,
  OpenLibraryBookLookup,
  OpenLibraryBookSearchResult,
  TmdbLookup,
  TmdbMediaType,
  TmdbSearchResult,
  TmdbSeasonLookup,
  TmdbSeasonSummary,
} from '@/types/lookups';
export type {
  AddGamesMode,
  IgnoredGame,
  JournalMode,
  LinkedAccount,
  PlaytimeProvider,
  PlaytimeSyncResponse,
  SteamSyncSettings,
  SyncApplyItem,
  SyncChange,
  SyncChangeKind,
  SyncCounts,
  SyncDecision,
} from '@/types/steam';
export type { AccountUpdate, AuthUser, UserSettingsUpdate } from '@/types/user';

export {
  useLoginMutation,
  useRegisterMutation,
  useUpdateAccountMutation,
} from './authEndpoints';

export {
  useDeleteAccountMutation,
  useGetOwnSettingsQuery,
  useGetUserSettingsQuery,
  useRemoveAvatarMutation,
  useRestoreBackupMutation,
  useUpdateUserSettingsMutation,
  useUploadAvatarMutation,
} from './userEndpoints';

export {
  useGetMediaEntriesQuery,
  useLazyGetMediaEntriesQuery,
  useCreateMediaEntryMutation,
  useUpdateMediaEntryMutation,
  useDeleteMediaEntryMutation,
  useGetDeletedEntriesQuery,
  useRestoreMediaEntryMutation,
} from './entriesEndpoints';

export {
  useGetLibraryStatsQuery,
  useGetLibraryValueQuery,
  useGetProfileStatsQuery,
  useGetYearRecapQuery,
  useUpdateFavoriteSlotMutation,
  useUnlockSecretMutation,
} from './profileEndpoints';

export {
  useGetFriendsQuery,
  useGetFriendEntriesQuery,
  useGetFollowersQuery,
  useAddFriendMutation,
  useRemoveFollowerMutation,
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
  useSearchIgdbGamesQuery,
  useLazySearchIgdbGamesQuery,
  useLazyFetchIgdbGameQuery,
  useLazyFetchTmdbCoverQuery,
  useSearchTmdbTitlesQuery,
  useLazySearchTmdbTitlesQuery,
  useLazyFetchTmdbTitleQuery,
  useFetchTmdbTitleQuery,
  useLazyFetchTmdbSeasonQuery,
  useLazyFetchOpenLibraryCoverQuery,
  useSearchOpenLibraryBooksQuery,
  useLazySearchOpenLibraryBooksQuery,
  useLazyFetchOpenLibraryBookQuery,
} from './coversEndpoints';

export {
  useGetLibraryStreamingQuery,
  useGetTitleStreamingQuery,
  useScanLibraryQuery,
  useGetUnpricedGamesQuery,
  usePreviewLibraryRepairMutation,
  useApplyLibraryRepairMutation,
  usePreviewTitlesMutation,
  useApplyTitlesMutation,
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

export {
  useCheckSalesMutation,
  useDismissNotificationsMutation,
  useGetNotificationsQuery,
  useMarkNotificationsReadMutation,
  useGetNotificationSettingsQuery,
  useUpdateNotificationSettingsMutation,
} from './notificationsEndpoints';

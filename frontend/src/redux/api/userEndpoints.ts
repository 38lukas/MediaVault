import type { RestoreOptions, RestoreResult } from '@/types/backup';
import type { OwnSettings, UserSettings } from '@/types/media';
import { LONG_TIMEOUT_MS, TAG_TYPES, mediaApi } from './baseApi';
import type { UserSettingsUpdate } from '@/types/user';

let lastSave: PromiseLike<unknown> = Promise.resolve();

// Current-user settings, avatar, import and account endpoints.
export const userEndpoints = mediaApi.injectEndpoints({
  endpoints: (builder) => ({
    // In friend view these are the friend's settings; components want useOwnSettings for the user's preferences.
    getUserSettings: builder.query<UserSettings, void>({
      query: () => '/users/me',
      providesTags: ['UserSettings'],
    }),

    getOwnSettings: builder.query<OwnSettings, void>({
      query: () => '/users/me/settings',
      providesTags: ['UserSettings'],
    }),

    updateUserSettings: builder.mutation<OwnSettings, UserSettingsUpdate>({
      // One after the other: lists are sent whole, so a slow earlier request must not overwrite a later choice.
      queryFn: async (body, _api, _options, request) => {
        const send = () => request({ url: '/users/me/settings', method: 'PATCH', body });
        const answer = lastSave.then(send, send);
        lastSave = answer;
        const { data, error } = await answer;
        return error ? { error } : { data: data as OwnSettings };
      },
      // Every control saves at once, so the new value shows right away and goes back if saving fails.
      async onQueryStarted(body, { dispatch, queryFulfilled }) {
        const changes = Object.fromEntries(
          Object.entries(body).map(([name, value]) => [name, value === 'none' ? null : value]),
        );
        const patches = (['getUserSettings', 'getOwnSettings'] as const).map((endpoint) =>
          dispatch(
            userEndpoints.util.updateQueryData(endpoint, undefined, (settings) => {
              Object.assign(settings, changes);
            }),
          ),
        );
        try {
          await queryFulfilled;
        } catch {
          patches.forEach((patch) => patch.undo());
        }
      },
      // Hidden elements, background and avatar frame travel with the profile stats, so those must refresh too.
      invalidatesTags: (_result, _error, body) => [
        'UserSettings',
        ...(body.profile_hidden_sections || body.profile_background || body.profile_avatar_frame
          ? (['ProfileStats'] as const)
          : []),
        // The reading pace changes the hours.
        ...(body.book_page_seconds || body.manga_page_seconds ? (['ProfileStats', 'YearRecap'] as const) : []),
        // The server leaves the own ratings out of the statistics and the recap.
        ...(body.show_own_ratings !== undefined ? (['ProfileStats', 'YearRecap'] as const) : []),
        ...(body.visible_to ? (['Friends'] as const) : []),
      ],
    }),

    uploadAvatar: builder.mutation<OwnSettings, File>({
      query: (file) => {
        const body = new FormData();
        body.append('file', file);
        return { url: '/users/me/avatar', method: 'POST', body, timeout: LONG_TIMEOUT_MS };
      },
      invalidatesTags: ['UserSettings'],
    }),

    removeAvatar: builder.mutation<OwnSettings, void>({
      query: () => ({ url: '/users/me/avatar', method: 'DELETE' }),
      invalidatesTags: ['UserSettings'],
    }),

    restoreBackup: builder.mutation<RestoreResult, RestoreOptions>({
      query: ({ file, dryRun, overwrite, restoreSettings, listsOnly }) => {
        const body = new FormData();
        body.append('file', file);
        return {
          url: '/users/me/backup/restore',
          method: 'POST',
          params: { dry_run: dryRun, overwrite, restore_settings: restoreSettings, lists_only: listsOnly },
          body,
          timeout: LONG_TIMEOUT_MS,
        };
      },
      invalidatesTags: (result) => (result?.applied ? TAG_TYPES : []),
    }),

    deleteAccount: builder.mutation<void, { password: string }>({
      query: (body) => ({ url: '/users/me/delete', method: 'POST', body }),
    }),
  }),
});

export const {
  useDeleteAccountMutation,
  useGetOwnSettingsQuery,
  useGetUserSettingsQuery,
  useRemoveAvatarMutation,
  useRestoreBackupMutation,
  useUpdateUserSettingsMutation,
  useUploadAvatarMutation,
} = userEndpoints;

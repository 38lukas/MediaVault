import type { UserSettings } from '@/types/media';
import { mediaApi } from './baseApi';
import type { UserSettingsUpdate } from '@/types/user';

// Current-user settings and avatar endpoints.
export const userEndpoints = mediaApi.injectEndpoints({
  endpoints: (builder) => ({
    getUserSettings: builder.query<UserSettings, void>({
      query: () => '/users/me',
      providesTags: ['UserSettings'],
    }),

    updateUserSettings: builder.mutation<UserSettings, UserSettingsUpdate>({
      query: (body) => ({ url: '/users/me/settings', method: 'PATCH', body }),
      // Hidden elements, background and avatar frame travel with the profile stats, so those must refresh too.
      invalidatesTags: (_result, _error, body) =>
        body.profile_hidden_sections || body.profile_background || body.profile_avatar_frame
          ? ['UserSettings', 'ProfileStats']
          : ['UserSettings'],
    }),

    uploadAvatar: builder.mutation<UserSettings, File>({
      query: (file) => {
        const body = new FormData();
        body.append('file', file);
        return { url: '/users/me/avatar', method: 'POST', body };
      },
      invalidatesTags: ['UserSettings'],
    }),

    deleteAccount: builder.mutation<void, { password: string }>({
      query: (body) => ({ url: '/users/me/delete', method: 'POST', body }),
    }),
  }),
});

export const {
  useDeleteAccountMutation,
  useGetUserSettingsQuery,
  useUpdateUserSettingsMutation,
  useUploadAvatarMutation,
} = userEndpoints;

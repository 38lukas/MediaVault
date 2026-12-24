import { LONG_TIMEOUT_MS, mediaApi } from './baseApi';
import type { NotificationList, NotificationSettings } from '@/types/notifications';

// Releases, new seasons and Steam sales of library titles, and which of them the user wants to hear about.
export const notificationsEndpoints = mediaApi.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query<NotificationList, void>({
      query: () => '/notifications',
      // Titles and covers come from the entries, and deleting an entry deletes its notifications.
      providesTags: ['Notifications', 'MediaEntries'],
    }),

    markNotificationsRead: builder.mutation<void, void>({
      query: () => ({ url: '/notifications/read', method: 'POST' }),
      // Clears only the badge: the open list keeps showing what is new until it is loaded again.
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await queryFulfilled.then(
          () =>
            dispatch(
              notificationsEndpoints.util.updateQueryData('getNotifications', undefined, (draft) => {
                draft.unread = 0;
              }),
            ),
          () => undefined,
        );
      },
    }),

    // Without an id: all of them. The bell takes them off its list itself, after they have folded away.
    dismissNotifications: builder.mutation<void, number | undefined>({
      query: (id) => ({ url: id == null ? '/notifications' : `/notifications/${id}`, method: 'DELETE' }),
    }),

    checkSales: builder.mutation<{ count: number }, void>({
      query: () => ({ url: '/notifications/check-sales', method: 'POST', timeout: LONG_TIMEOUT_MS }),
      invalidatesTags: ['Notifications'],
    }),

    getNotificationSettings: builder.query<NotificationSettings, void>({
      query: () => '/notifications/settings',
    }),

    updateNotificationSettings: builder.mutation<NotificationSettings, Partial<NotificationSettings>>({
      query: (body) => ({ url: '/notifications/settings', method: 'PATCH', body }),
      // Changed sale settings make the server search again.
      invalidatesTags: ['Notifications'],
      // Shows right away and goes back if saving fails.
      async onQueryStarted(changes, { dispatch, queryFulfilled }) {
        const shown = dispatch(
          notificationsEndpoints.util.updateQueryData('getNotificationSettings', undefined, (settings) => {
            Object.assign(settings, changes);
          }),
        );
        await queryFulfilled.catch(shown.undo);
      },
    }),
  }),
});

export const {
  useCheckSalesMutation,
  useDismissNotificationsMutation,
  useGetNotificationsQuery,
  useMarkNotificationsReadMutation,
  useGetNotificationSettingsQuery,
  useUpdateNotificationSettingsMutation,
} = notificationsEndpoints;

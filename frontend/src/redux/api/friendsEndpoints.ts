import { mediaApi } from './baseApi';
import type { Follower, Friend, FriendEntry } from '@/types/friends';

// Friends list add/remove endpoints.
export const friendsEndpoints = mediaApi.injectEndpoints({
  endpoints: (builder) => ({
    getFriends: builder.query<Friend[], void>({
      query: () => '/friends',
      providesTags: ['Friends'],
    }),

    // Friends' entries for the media with this external id.
    getFriendEntries: builder.query<FriendEntry[], string>({
      query: (externalId) => ({ url: '/friends/entries', params: { external_id: externalId } }),
      providesTags: ['Friends'],
    }),

    getFollowers: builder.query<Follower[], void>({
      query: () => '/friends/followers',
      providesTags: ['Friends'],
    }),

    // Takes the logged-in user out of the other person's list.
    removeFollower: builder.mutation<void, string>({
      query: (username) => ({
        url: `/friends/followers/${encodeURIComponent(username)}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Friends'],
    }),

    addFriend: builder.mutation<Friend, string>({
      query: (username) => ({
        url: '/friends',
        method: 'POST',
        body: { username },
      }),
      invalidatesTags: ['Friends', 'YearRecap'],
    }),

    removeFriend: builder.mutation<void, string>({
      query: (username) => ({
        url: `/friends/${encodeURIComponent(username)}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Friends', 'YearRecap'],
    }),
  }),
});

export const {
  useGetFriendsQuery,
  useGetFriendEntriesQuery,
  useGetFollowersQuery,
  useAddFriendMutation,
  useRemoveFollowerMutation,
  useRemoveFriendMutation,
} = friendsEndpoints;

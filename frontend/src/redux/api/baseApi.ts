import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import {
  AUTH_STORAGE_KEY,
  AUTH_TOKEN_STORAGE_KEY,
  clearUsername,
  endFriendView,
  enterFriendView,
  setUsername,
  type FriendViewEnd,
} from '@/redux/slices/authSlice';

// Normalizes NEXT_PUBLIC_API_URL into a clean base URL for RTK Query.
export function resolveApiBaseUrl(): string {
  let raw = (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api').trim();

  const markdownLink = raw.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
  if (markdownLink) {
    raw = markdownLink[1] || markdownLink[2];
  }
  raw = raw.replace(/^['"]|['"]$/g, '');
  raw = raw.replace(/\/+$/, '');
  raw = raw.replace(/^(https?:\/\/[^/]+)\/\1(?=\/|$)/i, '$1');
  return raw;
}

type AuthStateSlice = {
  auth: { username: string | null; token: string | null; viewingAs: string | null };
};

// Own-data reads that have a read-only friend counterpart under /friends/{name}/...
const FRIEND_VIEW_PATHS: Record<string, string> = {
  '/users/me': 'settings',
  '/entries': 'entries',
  '/library/streaming': 'library/streaming',
  '/lists': 'lists',
  '/profile/stats': 'profile/stats',
  '/profile/all-stats': 'profile/all-stats',
  '/profile/library-value': 'profile/library-value',
  '/profile/recap': 'profile/recap',
};

// Answers that mean the friend's library is no longer open to the user (backend services/privacy.py).
const FRIEND_VIEW_ENDS: Record<string, FriendViewEnd> = {
  'This user has not added you yet': 'waiting',
  'This user is private': 'closed',
  'That user is not in your friends list': 'removed',
};

// 401 here means a wrong password, not an expired session.
const NO_LOGOUT_ON_401 = new Set(['login', 'register', 'updateAccount']);

// A sleeping server needs up to a minute to answer the first request.
const DEFAULT_TIMEOUT_MS = 75_000;
// For requests that wait for many answers of other services or send a file: set it as `timeout` in the endpoint's query.
export const LONG_TIMEOUT_MS = 5 * 60_000;

// Attaches the logged-in user's bearer token to every request.
const rawBaseQuery = fetchBaseQuery({
  baseUrl: resolveApiBaseUrl(),
  timeout: DEFAULT_TIMEOUT_MS,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as AuthStateSlice).auth.token;
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

// Points an own-data read at the friend's read-only endpoint.
function toFriendView(args: string | FetchArgs, friend: string): string | FetchArgs {
  const url = typeof args === 'string' ? args : args.url;
  const target = FRIEND_VIEW_PATHS[url];
  if (!target) return args;
  const friendUrl = `/friends/${encodeURIComponent(friend)}/${target}`;
  return typeof args === 'string' ? friendUrl : { ...args, url: friendUrl };
}

// In friend view: reads go to the friend endpoints, writes are blocked.
// Logs out when the server rejects the token (expired or invalidated session).
const baseQueryWithViewGuard: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const { username, viewingAs, token: sentToken } = (api.getState() as AuthStateSlice).auth;
  let requestArgs = args;
  if (viewingAs) {
    const method =
      typeof args === 'string' ? 'GET' : (args.method ?? 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      return {
        error: {
          status: 403,
          data: { detail: 'Read-only while viewing a friend' },
        },
      };
    }
    requestArgs = toFriendView(args, viewingAs);
  }

  const result = await rawBaseQuery(requestArgs, api, extraOptions);
  // Another tab may have stored a newer login, e.g. after a password change there.
  const storedName = localStorage.getItem(AUTH_STORAGE_KEY);
  const storedToken = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  const newerLogin =
    storedName && storedToken && storedToken !== sentToken ? { username: storedName, token: storedToken } : null;
  // Only log out if the rejected token is still the current one (not a request that was
  // sent before a fresh token arrived).
  const currentToken = (api.getState() as AuthStateSlice).auth.token;
  if (
    result.error?.status === 401 &&
    !NO_LOGOUT_ON_401.has(api.endpoint) &&
    sentToken === currentToken
  ) {
    if (newerLogin?.username === username) {
      api.dispatch(setUsername(newerLogin));
      if (viewingAs) api.dispatch(enterFriendView(viewingAs));
      return rawBaseQuery(requestArgs, api, extraOptions);
    }
    api.dispatch(clearUsername());
    // That login belongs to the other tab and stays valid there.
    if (newerLogin) {
      localStorage.setItem(AUTH_STORAGE_KEY, newerLogin.username);
      localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, newerLogin.token);
    }
    api.dispatch(mediaApi.util.resetApiState());
  }
  if (viewingAs && viewingAs === (api.getState() as AuthStateSlice).auth.viewingAs) {
    const end = FRIEND_VIEW_ENDS[(result.error?.data as { detail?: string } | undefined)?.detail ?? ''];
    if (end) api.dispatch(endFriendView(end));
  }
  return result;
};

export const TAG_TYPES = [
  'MediaEntries',
  'DeletedEntries',
  'MediaLists',
  'UserSettings',
  'ProfileStats',
  'YearRecap',
  'Friends',
  'LibraryScan',
  'Streaming',
  'LinkedAccounts',
  'SteamIgnored',
  'Notifications',
] as const;

// Empty RTK Query API shell; domain endpoints are injected in sibling files.
export const mediaApi = createApi({
  reducerPath: 'mediaApi',
  baseQuery: baseQueryWithViewGuard,
  tagTypes: TAG_TYPES,
  endpoints: () => ({}),
});

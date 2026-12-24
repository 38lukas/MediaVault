'use client';

import { useEffect, useState } from 'react';
import { entriesEndpoints } from '@/redux/api/entriesEndpoints';
import { friendsEndpoints } from '@/redux/api/friendsEndpoints';
import { listsEndpoints } from '@/redux/api/listsEndpoints';
import { profileEndpoints } from '@/redux/api/profileEndpoints';
import { userEndpoints } from '@/redux/api/userEndpoints';
import { useAppDispatch } from '@/redux/hooks';

export type PreloadStep = 'settings' | 'entries' | 'profile' | 'lists' | 'friends';

interface PreloadState {
  ready: boolean;
  progress: number;
  // First request still running
  step: PreloadStep | null;
}

// The preload result belongs to one viewed library; a different key means it is stale.
interface KeyedPreloadState extends PreloadState {
  key: string;
}

// Fetches and caches everything the main pages need right after login (every media entry included),
// so navigating afterwards is instant.
// The subscriptions stay open for as long as the app is mounted, which keeps the data cached.
// Runs again whenever the viewed library changes (a friend's library, or back to your own), because the
// API cache is reset on those switches.
export function useAppPreload(username: string | null, viewingAs: string | null): PreloadState {
  const dispatch = useAppDispatch();
  const key = `${username ?? ''}|${viewingAs ?? ''}`;
  const [state, setState] = useState<KeyedPreloadState>({ key, ready: false, progress: 0, step: null });

  useEffect(() => {
    if (!username) return;
    let cancelled = false;
    const subscriptions: { unsubscribe: () => void }[] = [];

    const run = async () => {
      const tasks: { step: PreloadStep; request: PromiseLike<unknown> & { unsubscribe: () => void } }[] = [
        { step: 'settings', request: dispatch(userEndpoints.endpoints.getUserSettings.initiate()) },
        { step: 'settings', request: dispatch(userEndpoints.endpoints.getOwnSettings.initiate()) },
        { step: 'entries', request: dispatch(entriesEndpoints.endpoints.getMediaEntries.initiate()) },
        { step: 'profile', request: dispatch(profileEndpoints.endpoints.getProfileStats.initiate()) },
        { step: 'lists', request: dispatch(listsEndpoints.endpoints.getMediaLists.initiate()) },
        { step: 'friends', request: dispatch(friendsEndpoints.endpoints.getFriends.initiate()) },
        ...(viewingAs
          ? []
          : [{ step: 'friends' as const, request: dispatch(friendsEndpoints.endpoints.getFollowers.initiate()) }]),
      ];
      subscriptions.push(...tasks.map((task) => task.request));

      const pending = tasks.map((task) => task.step);
      const total = tasks.length;
      const report = () => {
        if (cancelled) return;
        setState({
          key,
          ready: false,
          progress: ((total - pending.length) / total) * 100,
          step: pending[0] ?? null,
        });
      };
      report();
      await Promise.all(
        tasks.map((task) =>
          Promise.resolve(task.request)
            .then(
              () => undefined,
              () => undefined,
            )
            .then(() => {
              pending.splice(pending.indexOf(task.step), 1);
              report();
            }),
        ),
      );
      if (cancelled) return;
      setState({ key, ready: true, progress: 100, step: null });
    };
    void run();

    return () => {
      cancelled = true;
      subscriptions.forEach((subscription) => subscription.unsubscribe());
    };
  }, [dispatch, username, viewingAs, key]);

  // Right after the viewed library changes, the old result must not count as ready.
  return state.key === key ? state : { ready: false, progress: 0, step: null };
}

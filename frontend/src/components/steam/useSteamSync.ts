'use client';

import { useCallback } from 'react';
import { useSyncSteamMutation, type PlaytimeSyncResponse } from '@/redux/api';
import { useAppDispatch } from '@/redux/hooks';
import { openSteamDialog } from '@/redux/slices/steamSyncSlice';

// Runs a Steam sync. With review on, found changes open the review dialog right away;
// with review off they are already saved, and `showReport` opens them read-only.
export function useSteamSync() {
  const dispatch = useAppDispatch();
  const [syncSteam, state] = useSyncSteamMutation();

  const run = useCallback(
    async ({ showReport = false }: { showReport?: boolean } = {}): Promise<PlaytimeSyncResponse> => {
      const response = await syncSteam().unwrap();
      if (response.changes.length > 0 && (!response.applied || showReport)) {
        dispatch(
          openSteamDialog({
            mode: response.applied ? 'report' : 'review',
            changes: response.changes,
            syncedAt: response.synced_at,
          }),
        );
      }
      return response;
    },
    [dispatch, syncSteam],
  );

  return [run, state] as const;
}

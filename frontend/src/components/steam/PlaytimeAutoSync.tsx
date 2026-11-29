'use client';

import { useEffect, useRef, useState } from 'react';
import { Button, Snackbar } from '@mui/material';
import { useT } from '@/i18n';
import { useGetLinkedAccountsQuery, type PlaytimeSyncResponse } from '@/redux/api';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { openSteamDialog } from '@/redux/slices/steamSyncSlice';
import { useSteamSync } from '@/components/steam/useSteamSync';

// Minimum time between automatic syncs; the backend has no scheduler (free Render plan).
const AUTO_SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000;

// Syncs Steam once per app load when auto-sync is on and the last sync is old enough.
// With review on, found changes open the review dialog; otherwise a snackbar reports them.
// Failures are silent here and shown in Settings → Steam Sync.
export function PlaytimeAutoSync() {
  const t = useT();
  const dispatch = useAppDispatch();
  const username = useAppSelector((state) => state.auth.username);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const { data: accounts } = useGetLinkedAccountsQuery(undefined, { skip: !username || !!viewingAs });
  const [runSync] = useSteamSync();
  const [report, setReport] = useState<PlaytimeSyncResponse | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current || !accounts || viewingAs) return;
    const steam = accounts.find((account) => account.provider === 'steam');
    if (!steam?.auto_sync) return;
    const last = steam.last_synced_at ? Date.parse(steam.last_synced_at) : 0;
    if (Date.now() - last < AUTO_SYNC_INTERVAL_MS) return;
    started.current = true;
    runSync()
      .then((response) => {
        if (response.applied && response.changes.length > 0) setReport(response);
      })
      .catch(() => undefined);
  }, [accounts, viewingAs, runSync]);

  return (
    <Snackbar
      open={report != null}
      autoHideDuration={8000}
      onClose={(_event, reason) => reason !== 'clickaway' && setReport(null)}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      message={report ? t('steam.snackbar', { count: report.changes.length }) : ''}
      action={
        <Button
          color="primary"
          size="small"
          onClick={() => {
            if (report) {
              dispatch(openSteamDialog({ mode: 'report', changes: report.changes, syncedAt: report.synced_at }));
            }
            setReport(null);
          }}
        >
          {t('steam.connection.details')}
        </Button>
      }
    />
  );
}

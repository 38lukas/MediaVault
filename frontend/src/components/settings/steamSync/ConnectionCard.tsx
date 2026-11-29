'use client';

import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { LinkOffIcon, SportsEsportsOutlinedIcon, SyncIcon } from '@/lib/icons';
import { useLocale, useT, type TranslationKey } from '@/i18n';
import {
  useLinkSteamMutation,
  useUnlinkSteamMutation,
  type LinkedAccount,
  type PlaytimeSyncResponse,
} from '@/redux/api';
import { useAppDispatch } from '@/redux/hooks';
import { openSteamDialog } from '@/redux/slices/steamSyncSlice';
import { useSteamSync } from '@/components/steam/useSteamSync';
import { Card } from './parts';

// Message for a failed Steam request, by HTTP status (server details are English-only).
export function steamErrorKey(error: unknown): TranslationKey {
  const status = (error as { status?: unknown } | undefined)?.status;
  if (status === 400) return 'steam.error.profile';
  if (status === 503) return 'steam.error.notConfigured';
  if (status === 502) return 'steam.error.unreachable';
  if (status === 429) return 'steam.error.tooSoon';
  return 'steam.error.generic';
}

// Connect form, or the connected account with sync / change / disconnect.
export function ConnectionCard({ steam }: { steam: LinkedAccount | undefined }) {
  const t = useT();
  const locale = useLocale();
  const dispatch = useAppDispatch();
  const [linkSteam, linkState] = useLinkSteamMutation();
  const [unlinkSteam, unlinkState] = useUnlinkSteamMutation();
  const [runSync, syncState] = useSteamSync();
  const [profileDraft, setProfileDraft] = useState('');
  const [editing, setEditing] = useState(false);
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const [lastRun, setLastRun] = useState<PlaytimeSyncResponse | null>(null);
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);

  const showForm = !steam || editing;
  const busy = linkState.isLoading || syncState.isLoading || unlinkState.isLoading;

  const sync = async () => {
    setErrorKey(null);
    setLastRun(null);
    try {
      setLastRun(await runSync());
    } catch (error) {
      setErrorKey(steamErrorKey(error));
    }
  };

  const handleConnect = async () => {
    setErrorKey(null);
    setLastRun(null);
    try {
      await linkSteam(profileDraft.trim()).unwrap();
    } catch (error) {
      setErrorKey(steamErrorKey(error));
      return;
    }
    setProfileDraft('');
    setEditing(false);
    await sync();
  };

  const handleUnlink = async () => {
    setConfirmUnlink(false);
    setErrorKey(null);
    setLastRun(null);
    try {
      await unlinkSteam().unwrap();
    } catch (error) {
      setErrorKey(steamErrorKey(error));
    }
  };

  const formatDate = (iso: string) => new Date(iso).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const counts = lastRun?.result;

  return (
    <Card icon={SportsEsportsOutlinedIcon} title={t('steam.connection.title')} subtitle={t('steam.connection.subtitle')}>
      <Stack spacing={2}>
        {steam && !editing && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box
              sx={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                flexShrink: 0,
                backgroundColor: steam.last_sync_error ? 'warning.main' : 'success.main',
                boxShadow: (theme) =>
                  `0 0 0 4px color-mix(in srgb, ${steam.last_sync_error ? theme.palette.warning.main : theme.palette.success.main} 20%, transparent)`,
              }}
            />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body1" sx={{ fontWeight: 700 }}>
                {t('steam.connection.connectedAs', { name: steam.display_name ?? steam.account_id })}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {steam.last_synced_at
                  ? t('steam.connection.lastSync', { date: formatDate(steam.last_synced_at) })
                  : t('steam.connection.neverSynced')}
              </Typography>
            </Box>
          </Box>
        )}

        {showForm && (
          <TextField
            fullWidth
            label={t('steam.connection.profileLabel')}
            placeholder="https://steamcommunity.com/id/..."
            value={profileDraft}
            onChange={(e) => setProfileDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && profileDraft.trim() && !busy) void handleConnect();
            }}
            helperText={t('steam.connection.profileHint')}
            disabled={busy}
          />
        )}

        {steam?.last_sync_error && !errorKey && !lastRun && (
          <Alert severity="warning">{t('steam.connection.lastError')}</Alert>
        )}
        {errorKey && <Alert severity="error">{t(errorKey)}</Alert>}
        {lastRun && counts && (lastRun.applied || lastRun.changes.length === 0) && (
          <Alert
            severity="success"
            action={
              lastRun.applied && lastRun.changes.length > 0 ? (
                <Button
                  color="inherit"
                  size="small"
                  onClick={() =>
                    dispatch(openSteamDialog({ mode: 'report', changes: lastRun.changes, syncedAt: lastRun.synced_at }))
                  }
                >
                  {t('steam.connection.details')}
                </Button>
              ) : undefined
            }
          >
            {lastRun.changes.length === 0
              ? t('steam.result.nothing')
              : t('steam.result.applied', {
                  updated: counts.updated,
                  created: counts.created,
                  days: counts.journal_days,
                  statuses: counts.status_changes,
                })}
          </Alert>
        )}

        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
          {showForm ? (
            <>
              <Button variant="contained" disabled={!profileDraft.trim() || busy} onClick={() => void handleConnect()}>
                {linkState.isLoading ? t('steam.connection.connecting') : t('steam.connection.connect')}
              </Button>
              {editing && (
                <Button color="inherit" onClick={() => setEditing(false)} sx={{ color: 'text.secondary' }}>
                  {t('common.cancel')}
                </Button>
              )}
            </>
          ) : (
            <>
              <Button
                variant="contained"
                startIcon={syncState.isLoading ? <CircularProgress size={16} color="inherit" /> : <SyncIcon />}
                disabled={busy}
                onClick={() => void sync()}
              >
                {syncState.isLoading ? t('steam.connection.syncing') : t('steam.connection.syncNow')}
              </Button>
              <Button variant="outlined" disabled={busy} onClick={() => setEditing(true)}>
                {t('steam.connection.change')}
              </Button>
              <Button
                color="error"
                startIcon={<LinkOffIcon />}
                disabled={busy}
                onClick={() => setConfirmUnlink(true)}
                sx={{ ml: { sm: 'auto' } }}
              >
                {t('steam.connection.disconnect')}
              </Button>
            </>
          )}
        </Box>
      </Stack>

      <Dialog open={confirmUnlink} onClose={() => setConfirmUnlink(false)}>
        <DialogContent>
          <Typography>{t('steam.connection.disconnectConfirm')}</Typography>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={() => setConfirmUnlink(false)}>
            {t('common.cancel')}
          </Button>
          <Button color="error" variant="contained" onClick={() => void handleUnlink()}>
            {t('steam.connection.disconnect')}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}

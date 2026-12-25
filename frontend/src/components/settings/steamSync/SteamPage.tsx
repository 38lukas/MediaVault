'use client';

import { useState } from 'react';
import { Alert, Box, Button, CircularProgress, Link, TextField, Typography } from '@mui/material';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Loader } from '@/components/layout/Loader';
import { useSteamSync } from '@/components/steam/useSteamSync';
import { SyncIcon } from '@/lib/icons';
import { useLocale, useT, type TranslationKey } from '@/i18n';
import {
  useGetLinkedAccountsQuery,
  useLinkSteamMutation,
  useUnlinkSteamMutation,
  useUpdateSteamSettingsMutation,
  type LinkedAccount,
  type PlaytimeSyncResponse,
} from '@/redux/api';
import { useAppDispatch } from '@/redux/hooks';
import { openSteamDialog } from '@/redux/slices/steamSyncSlice';
import { ApplyBar, SettingGroup, SettingRow } from '../parts';
import { useSettingsDraft } from '../useSettingsDraft';
import { IgnoredGames } from './IgnoredGames';
import { SyncSettings } from './SyncSettings';

// Message for a failed Steam request, by HTTP status (server details are English-only).
function steamErrorKey(error: unknown): TranslationKey {
  const status = (error as { status?: unknown } | undefined)?.status;
  if (status === 400) return 'steam.error.profile';
  if (status === 503) return 'steam.error.notConfigured';
  if (status === 502) return 'steam.error.unreachable';
  if (status === 429) return 'steam.error.tooSoon';
  return 'steam.error.generic';
}

function StatusDot({ failed }: { failed: boolean }) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-block',
        width: 8,
        height: 8,
        mr: 1.25,
        verticalAlign: 'middle',
        borderRadius: '50%',
        backgroundColor: failed ? 'warning.main' : 'success.main',
      }}
    />
  );
}

// Result of the last sync started on this page.
function SyncResult({ run }: { run: PlaytimeSyncResponse }) {
  const t = useT();
  const dispatch = useAppDispatch();
  const { changes, result, synced_at: syncedAt } = run;
  // Review is on: the dialog shows the changes, nothing is saved yet.
  if (!run.applied && changes.length > 0) return null;
  return (
    <Alert
      severity="success"
      action={
        changes.length > 0 ? (
          <Button
            color="inherit"
            size="small"
            onClick={() => dispatch(openSteamDialog({ mode: 'report', changes, syncedAt }))}
          >
            {t('steam.connection.details')}
          </Button>
        ) : undefined
      }
    >
      {changes.length === 0
        ? t('steam.result.nothing')
        : t('steam.result.applied', {
            updated: result.updated,
            created: result.created,
            days: result.journal_days,
            statuses: result.status_changes,
          })}
    </Alert>
  );
}

// The user's own Steam API key: typed text replaces it, null removes the saved one.
function ApiKeyRow({
  steam,
  value,
  onChange,
}: {
  steam: LinkedAccount;
  value: string | null | undefined;
  onChange: (value: string | null | undefined) => void;
}) {
  const t = useT();
  const removing = value === null;
  return (
    <SettingRow
      wide
      title={t('steam.settings.apiKey')}
      hint={t('settings.steam.apiKeyHint')}
      note={
        <Link href="https://steamcommunity.com/dev/apikey" target="_blank" rel="noopener noreferrer">
          {t('steam.settings.apiKeyLink')}
        </Link>
      }
      control={
        <>
          <TextField
            fullWidth
            type="password"
            autoComplete="new-password"
            value={value ?? ''}
            onChange={(event) => onChange(event.target.value.trim() || undefined)}
            placeholder={t(steam.has_api_key ? 'settings.steam.apiKeyReplace' : 'steam.settings.apiKeyPlaceholder')}
            slotProps={{ htmlInput: { 'aria-label': t('steam.settings.apiKey'), maxLength: 200 } }}
          />
          {steam.has_api_key && (
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 32, mt: 0.5 }}>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {t(removing ? 'steam.settings.apiKeyRemoving' : 'steam.settings.apiKeySaved')}
              </Typography>
              {!removing && (
                <Button size="small" onClick={() => onChange(null)} sx={{ mr: -1, color: 'text.secondary' }}>
                  {t('common.remove')}
                </Button>
              )}
            </Box>
          )}
        </>
      }
    />
  );
}

// Connect Steam, or everything about the connected account: sync, what a sync may do, and ignored games.
export function SteamPage() {
  const t = useT();
  const locale = useLocale();
  const { data: accounts, isLoading } = useGetLinkedAccountsQuery();
  const steam = accounts?.find((account) => account.provider === 'steam');
  const [linkSteam, linkState] = useLinkSteamMutation();
  const [unlinkSteam, unlinkState] = useUnlinkSteamMutation();
  const [runSync, syncState] = useSteamSync();
  const [saveSettings] = useUpdateSteamSettingsMutation();
  const [profileDraft, setProfileDraft] = useState('');
  const [editing, setEditing] = useState(false);
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const [lastRun, setLastRun] = useState<PlaytimeSyncResponse | null>(null);
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);
  const { current, changes, dirty, change, discard } = useSettingsDraft<{ api_key?: string | null }>(
    'steam',
    { api_key: undefined },
  );

  const busy = linkState.isLoading || syncState.isLoading || unlinkState.isLoading;

  if (isLoading) return <Loader label={t('loading.steam')} size="section" />;

  const run = async (action: () => Promise<void>) => {
    setErrorKey(null);
    setLastRun(null);
    try {
      await action();
    } catch (error) {
      setErrorKey(steamErrorKey(error));
    }
  };

  const sync = async () => setLastRun(await runSync());

  const handleConnect = () =>
    run(async () => {
      await linkSteam(profileDraft.trim()).unwrap();
      // A typed key belongs to the account that is being replaced.
      discard();
      setProfileDraft('');
      setEditing(false);
      await sync();
    });

  const handleUnlink = () => {
    setConfirmUnlink(false);
    return run(async () => {
      await unlinkSteam().unwrap();
      discard();
    });
  };

  const profileForm = (
    <Box
      component="form"
      onSubmit={(event) => {
        event.preventDefault();
        if (profileDraft.trim() && !busy) void handleConnect();
      }}
      sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { sm: 'flex-start' }, gap: 1.5 }}
    >
      <TextField
        fullWidth
        label={t('steam.connection.profileLabel')}
        placeholder="https://steamcommunity.com/id/..."
        value={profileDraft}
        onChange={(event) => setProfileDraft(event.target.value)}
        helperText={t('steam.connection.profileHint')}
        disabled={busy}
      />
      <Button type="submit" variant="contained" disabled={!profileDraft.trim() || busy} sx={{ flexShrink: 0 }}>
        {linkState.isLoading ? t('steam.connection.connecting') : t('steam.connection.connect')}
      </Button>
    </Box>
  );

  const messages = (
    <>
      {steam?.last_sync_error && !errorKey && !lastRun && (
        <Alert severity="warning">{t('steam.connection.lastError')}</Alert>
      )}
      {errorKey && <Alert severity="error">{t(errorKey)}</Alert>}
      {lastRun && <SyncResult run={lastRun} />}
    </>
  );

  if (!steam) {
    return (
      <SettingGroup>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, py: 1.5 }}>
          {profileForm}
          {messages}
        </Box>
      </SettingGroup>
    );
  }

  const lastSync =
    steam.last_synced_at &&
    new Date(steam.last_synced_at).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <>
      <SettingGroup>
        <SettingRow
          wide
          title={
            <>
              <StatusDot failed={Boolean(steam.last_sync_error)} />
              {t('steam.connection.connectedAs', { name: steam.display_name ?? steam.account_id })}
            </>
          }
          note={lastSync ? t('steam.connection.lastSync', { date: lastSync }) : t('steam.connection.neverSynced')}
          control={
            <Button
              fullWidth
              variant="contained"
              startIcon={syncState.isLoading ? <CircularProgress size={16} color="inherit" /> : <SyncIcon />}
              disabled={busy}
              onClick={() => void run(sync)}
            >
              {syncState.isLoading ? t('steam.connection.syncing') : t('steam.connection.syncNow')}
            </Button>
          }
        >
          {(steam.last_sync_error || errorKey || lastRun) && messages}
        </SettingRow>
        <SettingRow
          title={t('steam.connection.change')}
          hint={t('settings.steam.changeHint')}
          control={
            <Button variant="outlined" disabled={busy} aria-expanded={editing} onClick={() => setEditing(!editing)}>
              {t(editing ? 'common.cancel' : 'settings.change')}
            </Button>
          }
        >
          {editing && profileForm}
        </SettingRow>
        <ApiKeyRow steam={steam} value={current.api_key} onChange={(api_key) => change({ api_key })} />
        <SettingRow
          title={t('settings.steam.disconnect')}
          hint={t('settings.steam.disconnectHint')}
          control={
            <Button variant="outlined" color="error" disabled={busy} onClick={() => setConfirmUnlink(true)}>
              {t('steam.connection.disconnect')}
            </Button>
          }
        />
      </SettingGroup>
      <SyncSettings steam={steam} />
      <IgnoredGames />
      <ApplyBar
        dirty={dirty}
        errorText={t('steam.settings.saveFailed')}
        onApply={async () => {
          await saveSettings(changes).unwrap();
          discard();
        }}
        onDiscard={discard}
      />
      <ConfirmDialog
        open={confirmUnlink}
        title={t('settings.steam.disconnect')}
        text={t('steam.connection.disconnectConfirm')}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('steam.connection.disconnect')}
        onCancel={() => setConfirmUnlink(false)}
        onConfirm={() => void handleUnlink()}
      />
    </>
  );
}

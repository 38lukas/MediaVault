'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, CircularProgress, TextField } from '@mui/material';
import { mediaApi, useGetOwnSettingsQuery, useUpdateAccountMutation } from '@/redux/api';
import { replaceOverlayEntry } from '@/lib/useCloseOnBack';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { clearUsername, setUsername } from '@/redux/slices/authSlice';
import { setLanguage } from '@/redux/slices/settingsSlice';
import { LANGUAGES, LANGUAGE_NAMES, useLanguage, useT } from '@/i18n';
import { getStartPage, setStartPage } from '@/lib/devicePrefs';
import { getApiErrorMessage } from '@/utils/apiError';
import { downloadBackup } from '@/utils/backup';
import { DeleteAccountRow } from './DeleteAccountRow';
import { RestoreBackupRow } from './RestoreBackupRow';
import { useSaveFeedback } from './SaveFeedback';
import { ApplyBar, SelectRow, SettingGroup, SettingRow } from './parts';
import { useSettingsDraft } from './useSettingsDraft';

const MIN_PASSWORD_LENGTH = 8; // Must match MIN_PASSWORD_LENGTH in backend app/core/security.py.
const START_PAGES = ['profile', 'library', 'journal', 'lists'] as const;
const NO_PASSWORDS = { currentPassword: '', newPassword: '', confirmPassword: '' };

// Account: rename, change the password, save or restore a backup, log out, delete the account.
export function AccountPage() {
  const t = useT();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const loginName = useAppSelector((state) => state.auth.username) ?? '';
  const { data: settings } = useGetOwnSettingsQuery(undefined, { skip: !loginName });
  const [updateAccount] = useUpdateAccountMutation();

  const username = settings?.username ?? loginName;
  const { current, dirty, change, discard } = useSettingsDraft('account', { username, ...NO_PASSWORDS });
  const { currentPassword, newPassword, confirmPassword } = current;
  const passwordStarted = Boolean(currentPassword || newPassword || confirmPassword);
  const [passwordOpen, setPasswordOpen] = useState(passwordStarted);

  const newUsername = current.username.trim();
  const usernameChanged = newUsername !== username;
  const tooShort = Boolean(newPassword) && newPassword.length < MIN_PASSWORD_LENGTH;
  const mismatch = Boolean(newPassword && confirmPassword) && newPassword !== confirmPassword;
  const passwordValid = Boolean(currentPassword && newPassword) && !tooShort && newPassword === confirmPassword;
  const valid =
    Boolean(newUsername) && (usernameChanged || passwordStarted) && (!passwordStarted || passwordValid);

  const closePassword = () => {
    setPasswordOpen(false);
    change(NO_PASSWORDS);
  };

  const handleApply = async () => {
    const result = await updateAccount({
      ...(usernameChanged && { new_username: newUsername }),
      ...(passwordStarted && { current_password: currentPassword, new_password: newPassword }),
    }).unwrap();
    dispatch(setUsername({ username: result.username, token: result.access_token }));
    dispatch(mediaApi.util.invalidateTags(['UserSettings', 'MediaEntries', 'ProfileStats']));
    setPasswordOpen(false);
    discard();
  };

  const handleLogout = () => {
    dispatch(clearUsername());
    dispatch(mediaApi.util.resetApiState());
    // The dialog that deletes the account can still be open.
    replaceOverlayEntry();
    router.replace('/');
  };

  return (
    <>
      <SettingGroup>
        <SettingRow
          wide
          title={t('settings.account.username')}
          control={
            <TextField
              fullWidth
              value={current.username}
              onChange={(event) => change({ username: event.target.value })}
              error={!newUsername}
              autoComplete="username"
              slotProps={{ htmlInput: { 'aria-label': t('settings.account.username') } }}
            />
          }
        />
        <SettingRow
          title={t('settings.account.password')}
          note={t('settings.account.passwordTooShort', { count: MIN_PASSWORD_LENGTH })}
          control={
            <Button
              variant="outlined"
              aria-expanded={passwordOpen}
              onClick={passwordOpen ? closePassword : () => setPasswordOpen(true)}
            >
              {t(passwordOpen ? 'common.cancel' : 'settings.change')}
            </Button>
          }
        >
          {passwordOpen && (
            <>
              <TextField
                label={t('settings.account.currentPassword')}
                type="password"
                value={currentPassword}
                onChange={(event) => change({ currentPassword: event.target.value })}
                autoComplete="current-password"
                autoFocus
              />
              <TextField
                label={t('settings.account.newPassword')}
                type="password"
                value={newPassword}
                onChange={(event) => change({ newPassword: event.target.value })}
                error={tooShort}
                helperText={tooShort && t('settings.account.passwordTooShort', { count: MIN_PASSWORD_LENGTH })}
                autoComplete="new-password"
              />
              <TextField
                label={t('settings.account.confirmPassword')}
                type="password"
                value={confirmPassword}
                onChange={(event) => change({ confirmPassword: event.target.value })}
                error={mismatch}
                helperText={mismatch && t('settings.account.passwordsDontMatch')}
                autoComplete="new-password"
              />
            </>
          )}
        </SettingRow>
        <LanguageRow />
        <StartPageRow />
        <BackupRow />
        <RestoreBackupRow />
        <SettingRow
          title={t('settings.account.logout')}
          hint={t('settings.account.logoutHint')}
          control={
            <Button variant="outlined" onClick={handleLogout}>
              {t('settings.account.logout')}
            </Button>
          }
        />
        <DeleteAccountRow onDeleted={handleLogout} />
      </SettingGroup>
      <ApplyBar
        dirty={dirty}
        valid={valid}
        onApply={handleApply}
        onDiscard={() => {
          setPasswordOpen(false);
          discard();
        }}
      />
    </>
  );
}

function LanguageRow() {
  const t = useT();
  const dispatch = useAppDispatch();
  return (
    <SelectRow
      title={t('settings.account.language')}
      note={t('settings.deviceOnly')}
      value={useLanguage()}
      options={LANGUAGES.map((code) => ({ value: code, label: LANGUAGE_NAMES[code] }))}
      onChange={(code) => dispatch(setLanguage(code))}
    />
  );
}

function StartPageRow() {
  const t = useT();
  const report = useSaveFeedback();
  const [startPage, setShownStartPage] = useState(getStartPage);
  return (
    <SelectRow
      title={t('settings.account.startPage')}
      hint={t('settings.account.startPageHint')}
      note={t('settings.deviceOnly')}
      value={startPage}
      options={START_PAGES.map((page) => ({ value: page, label: t(`nav.${page}`) }))}
      onChange={(page) => {
        setStartPage(page);
        setShownStartPage(page);
        report();
      }}
    />
  );
}

// Saves everything the user has entered as one JSON file.
function BackupRow() {
  const t = useT();
  const dispatch = useAppDispatch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const download = async () => {
    setBusy(true);
    setError(null);
    try {
      await downloadBackup(dispatch);
    } catch (failure) {
      setError(getApiErrorMessage(failure, t('settings.account.backupFailed'), t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingRow
      title={t('settings.account.backup')}
      hint={t('settings.account.backupHint')}
      control={
        <Button
          variant="outlined"
          disabled={busy}
          startIcon={busy ? <CircularProgress size={16} color="inherit" /> : undefined}
          onClick={() => void download()}
        >
          {t('settings.account.backupDownload')}
        </Button>
      }
    >
      {error && <Alert severity="error">{error}</Alert>}
    </SettingRow>
  );
}

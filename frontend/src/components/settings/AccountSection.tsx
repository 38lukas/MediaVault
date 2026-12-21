'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Alert,
  Box,
  Button,
  Stack,
  TextField,
} from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { clearUsername, setUsername } from '@/redux/slices/authSlice';
import {
  cancelEditingPassword,
  cancelEditingUsername,
  initAccountDrafts,
  resetAccountDrafts,
  setConfirmPasswordDraft,
  setCurrentPasswordDraft,
  setNewPasswordDraft,
  setUsernameDraft,
  startEditingPassword,
  startEditingUsername,
} from '@/redux/slices/settingsSlice';
import {
  mediaApi,
  useGetUserSettingsQuery,
  useUpdateAccountMutation,
} from '@/redux/api';
import { getApiErrorMessage } from '@/utils/apiError';
import { useT } from '@/i18n';

const PASSWORD_MASK = '******';
const MIN_PASSWORD_LENGTH = 8; // Must match MIN_PASSWORD_LENGTH in backend app/core/security.py.

// Account settings: rename, change password, and log out.
export function AccountSection() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const t = useT();
  const username = useAppSelector((state) => state.auth.username);
  const usernameDraft = useAppSelector((state) => state.settings.usernameDraft);
  const currentPasswordDraft = useAppSelector((state) => state.settings.currentPasswordDraft);
  const newPasswordDraft = useAppSelector((state) => state.settings.newPasswordDraft);
  const confirmPasswordDraft = useAppSelector((state) => state.settings.confirmPasswordDraft);
  const editingUsername = useAppSelector((state) => state.settings.editingUsername);
  const editingPassword = useAppSelector((state) => state.settings.editingPassword);

  const { data: settings, isLoading: settingsLoading } = useGetUserSettingsQuery(undefined, {
    skip: !username,
  });
  const [updateAccount, updateState] = useUpdateAccountMutation();

  const currentName = settings?.username ?? username ?? '';

  useEffect(() => {
    if (settings?.username) {
      dispatch(initAccountDrafts(settings.username));
    } else if (username) {
      dispatch(initAccountDrafts(username));
    }
  }, [dispatch, settings?.username, username]);

  const passwordsMatch =
    !newPasswordDraft || newPasswordDraft === confirmPasswordDraft;
  const usernameChanged = usernameDraft.trim() !== currentName;
  const isEditing = editingUsername || editingPassword;
  const canSaveUsername = editingUsername && usernameChanged;
  const newPasswordTooShort =
    Boolean(newPasswordDraft) && newPasswordDraft.length < MIN_PASSWORD_LENGTH;
  const canSavePassword =
    editingPassword &&
    Boolean(currentPasswordDraft) &&
    Boolean(newPasswordDraft) &&
    !newPasswordTooShort &&
    passwordsMatch;
  const canSave = canSaveUsername || canSavePassword;

  const handleSave = async () => {
    if (!canSave) return;

    const trimmedUsername = usernameDraft.trim();
    try {
      const result = await updateAccount({
        ...(canSaveUsername ? { new_username: trimmedUsername } : {}),
        ...(canSavePassword
          ? {
              current_password: currentPasswordDraft,
              new_password: newPasswordDraft,
            }
          : {}),
      }).unwrap();

      dispatch(setUsername({ username: result.username, token: result.access_token }));
      dispatch(mediaApi.util.invalidateTags(['UserSettings', 'MediaEntries', 'ProfileStats']));
      dispatch(resetAccountDrafts());
    } catch {
    }
  };

  const handleLogout = () => {
    dispatch(clearUsername());
    dispatch(mediaApi.util.resetApiState());
    router.push('/');
  };

  const handleUsernameEditToggle = () => {
    if (editingUsername) {
      dispatch(cancelEditingUsername(currentName));
    } else {
      dispatch(startEditingUsername());
    }
  };

  const handlePasswordEditToggle = () => {
    if (editingPassword) {
      dispatch(cancelEditingPassword());
    } else {
      dispatch(startEditingPassword());
    }
  };

  if (settingsLoading && !settings) {
    return (
      <Loader label={t('loading.settings')} size="section" />
    );
  }

  return (
    <Stack spacing={3} sx={{ flex: 1, minWidth: 0 }}>
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, alignItems: { xs: 'stretch', sm: 'flex-start' } }}>
        <TextField
          label={t('settings.account.username')}
          value={usernameDraft}
          onChange={(e) => dispatch(setUsernameDraft(e.target.value))}
          fullWidth
          disabled={!editingUsername}
          autoComplete="username"
        />
        <Button
          variant="contained"
          onClick={handleUsernameEditToggle}
          sx={{ flexShrink: 0, minWidth: 88, minHeight: { xs: 44, sm: 'auto' } }}
        >
          {editingUsername ? t('common.cancel') : t('common.edit')}
        </Button>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, alignItems: { xs: 'stretch', sm: 'flex-start' } }}>
        <TextField
          label={t('settings.account.currentPassword')}
          type="password"
          value={editingPassword ? currentPasswordDraft : PASSWORD_MASK}
          onChange={(e) => dispatch(setCurrentPasswordDraft(e.target.value))}
          fullWidth
          disabled={!editingPassword}
          required={editingPassword}
          autoComplete="current-password"
        />
        <Button
          variant="contained"
          onClick={handlePasswordEditToggle}
          sx={{ flexShrink: 0, minWidth: 88, minHeight: { xs: 44, sm: 'auto' } }}
        >
          {editingPassword ? t('common.cancel') : t('common.edit')}
        </Button>
      </Box>

      {editingPassword && (
        <>
          <TextField
            label={t('settings.account.newPassword')}
            type="password"
            value={newPasswordDraft}
            onChange={(e) => dispatch(setNewPasswordDraft(e.target.value))}
            fullWidth
            error={newPasswordTooShort}
            helperText={
              newPasswordTooShort
                ? t('settings.account.passwordTooShort', { count: MIN_PASSWORD_LENGTH })
                : undefined
            }
            autoComplete="new-password"
          />
          <TextField
            label={t('settings.account.confirmPassword')}
            type="password"
            value={confirmPasswordDraft}
            onChange={(e) => dispatch(setConfirmPasswordDraft(e.target.value))}
            fullWidth
            error={Boolean(newPasswordDraft) && !passwordsMatch}
            helperText={
              newPasswordDraft && !passwordsMatch ? t('settings.account.passwordsDontMatch') : undefined
            }
            autoComplete="new-password"
          />
        </>
      )}

      {updateState.isError && (
        <Alert severity="error">
          {getApiErrorMessage(updateState.error, t('settings.account.updateFailed'), t)}
        </Alert>
      )}
      {updateState.isSuccess && (
        <Alert severity="success">{t('settings.account.updated')}</Alert>
      )}

      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
        {isEditing && (
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={!canSave || updateState.isLoading}
          >
            {updateState.isLoading ? t('common.saving') : t('common.save')}
          </Button>
        )}
        <Button variant="outlined" color="inherit" onClick={handleLogout}>
          {t('settings.account.logout')}
        </Button>
      </Box>
    </Stack>
  );
}

'use client';

import { useState, type FormEvent } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  TextField,
} from '@mui/material';
import { DialogHeader } from '@/components/common/DialogHeader';
import { useDeleteAccountMutation } from '@/redux/api';
import { useCloseOnBack } from '@/lib/useCloseOnBack';
import { useT } from '@/i18n';
import { getApiErrorMessage } from '@/utils/apiError';
import { SettingRow } from './parts';

// Deletes the account for good; the password confirms it. onDeleted has to end the session.
export function DeleteAccountRow({ onDeleted }: { onDeleted: () => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [deleteAccount, { isLoading, error, reset }] = useDeleteAccountMutation();
  const wrongPassword = error != null && 'status' in error && error.status === 403;

  const close = () => {
    if (isLoading) return;
    setOpen(false);
    setPassword('');
    reset();
  };

  useCloseOnBack(open, close);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!password || isLoading) return;
    const result = await deleteAccount({ password });
    if (!result.error) onDeleted();
  };

  return (
    <>
      <SettingRow
        title={t('settings.account.delete')}
        hint={t('settings.account.deleteHint')}
        control={
          <Button variant="outlined" color="error" onClick={() => setOpen(true)}>
            {t('settings.account.deleteOpen')}
          </Button>
        }
      />
      <Dialog open={open} onClose={close} maxWidth="xs" fullWidth slotProps={{ paper: { component: 'form', onSubmit: submit } }}>
        <DialogHeader title={t('settings.account.deleteTitle')} onClose={close} closeDisabled={isLoading} />
        <DialogContent>
          <DialogContentText sx={{ mb: 2.5 }}>{t('settings.account.deleteText')}</DialogContentText>
          {error && !wrongPassword && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {getApiErrorMessage(error, t('settings.account.deleteFailed'), t)}
            </Alert>
          )}
          <TextField
            fullWidth
            autoFocus
            type="password"
            label={t('settings.account.currentPassword')}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (error) reset();
            }}
            error={wrongPassword}
            helperText={wrongPassword && t('settings.account.wrongPassword')}
            autoComplete="current-password"
            sx={{ mt: 0.5 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={close} disabled={isLoading}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="contained" color="error" disabled={!password || isLoading}>
            {t('settings.account.deleteConfirm')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

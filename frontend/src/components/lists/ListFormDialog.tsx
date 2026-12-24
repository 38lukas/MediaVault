'use client';

import { type FormEvent } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  Stack,
  TextField,
} from '@mui/material';
import { DialogHeader } from '@/components/common/DialogHeader';
import { useCloseOnBack } from '@/lib/useCloseOnBack';
import { useIsMobile } from '@/lib/useIsMobile';
import { useT } from '@/i18n';

// Create and edit share one dialog; the parent owns the field values.
export function ListFormDialog({
  open,
  title,
  submitLabel,
  name,
  description,
  pending,
  error,
  onNameChange,
  onDescriptionChange,
  onClose,
  onSubmit,
}: {
  open: boolean;
  title: string;
  submitLabel: string;
  name: string;
  description: string;
  pending: boolean;
  error: string | null;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const t = useT();
  const isMobile = useIsMobile();
  useCloseOnBack(open, () => {
    if (!pending) onClose();
  });
  return (
    <Dialog
      open={open}
      onClose={pending ? undefined : onClose}
      fullWidth
      fullScreen={isMobile}
      maxWidth="sm"
      slotProps={{
        paper: {
          component: 'form',
          onSubmit: (event: FormEvent) => {
            event.preventDefault();
            onSubmit();
          },
        },
      }}
    >
      <DialogHeader title={title} onClose={onClose} closeDisabled={pending} />
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            autoFocus
            label={t('lists.name')}
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
            required
            fullWidth
            disabled={pending}
            slotProps={{ htmlInput: { maxLength: 120 } }}
          />
          <TextField
            label={t('lists.description')}
            value={description}
            onChange={(event) => onDescriptionChange(event.target.value)}
            fullWidth
            multiline
            minRows={3}
            disabled={pending}
            slotProps={{ htmlInput: { maxLength: 1000 } }}
          />
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button type="button" onClick={onClose} disabled={pending}>
          {t('common.cancel')}
        </Button>
        <Button
          type="submit"
          variant="contained"
          disabled={pending || !name.trim()}
        >
          {pending ? t('common.saving') : submitLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

'use client';

import { type FormEvent } from 'react';
import {
  Alert,
  Button,
  Dialog,
  IconButton,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
} from '@mui/material';
import { CloseIcon } from '@/lib/icons';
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
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {title}
        {isMobile && (
          <IconButton aria-label={t('common.cancel')} onClick={onClose} disabled={pending} edge="end">
            <CloseIcon />
          </IconButton>
        )}
      </DialogTitle>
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
      <DialogActions sx={{ px: 3, pb: 2, flexWrap: 'wrap', gap: 1 }}>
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

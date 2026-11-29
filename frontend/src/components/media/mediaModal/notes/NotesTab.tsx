'use client';

import { TextField } from '@mui/material';
import { useT } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { patchForm } from '@/redux/slices/mediaModalSlice';
import { NOTES_MAX_LENGTH } from '@/types/media';

// Private free-text notes / review of an entry. Never shown in friend view (the tab is disabled there).
export function NotesTab() {
  const dispatch = useAppDispatch();
  const t = useT();
  const notes = useAppSelector((state) => state.mediaModal.form.notes);

  return (
    <TextField
      label={t('modal.notes')}
      placeholder={t('modal.notesPlaceholder')}
      multiline
      minRows={8}
      maxRows={20}
      fullWidth
      value={notes}
      onChange={(e) => dispatch(patchForm({ notes: e.target.value }))}
      helperText={
        notes.length > NOTES_MAX_LENGTH * 0.9 ? `${notes.length} / ${NOTES_MAX_LENGTH}` : t('modal.notesPrivate')
      }
      slotProps={{ inputLabel: { shrink: true }, htmlInput: { maxLength: NOTES_MAX_LENGTH } }}
    />
  );
}

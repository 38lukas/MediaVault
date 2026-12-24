'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Snackbar } from '@mui/material';
import { useT } from '@/i18n';
import { palette } from '@/lib/palette';
import { MOBILE_NAV_HEIGHT } from '@/lib/theme';
import { useUpdateUserSettingsMutation, type UserSettingsUpdate } from '@/redux/api';
import { getApiErrorMessage } from '@/utils/apiError';

const SAVED_MS = 1600;
const ERROR_MS = 8000;

const SaveContext = createContext<(saving?: Promise<unknown>) => void>(() => undefined);

// Says in the corner how saving went. Give it the unwrapped request, or nothing for a choice kept on this device.
export const useSaveFeedback = () => useContext(SaveContext);

// Saves account settings at once; the control shows the new value right away and goes back if saving fails.
export function useSaveSettings(): (changes: UserSettingsUpdate) => void {
  const report = useSaveFeedback();
  const [update] = useUpdateUserSettingsMutation();
  return (changes) => report(update(changes).unwrap());
}

// Floats above the page, so nothing moves when it comes and goes.
export function SaveFeedback({ children }: { children: ReactNode }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<{ text: string; failed: boolean } | null>(null);

  const report = useCallback(
    (saving?: Promise<unknown>) => {
      const show = (text: string, failed: boolean) => {
        setNote({ text, failed });
        setOpen(true);
      };
      Promise.resolve(saving).then(
        () => show(t('settings.saved'), false),
        (failure) => show(getApiErrorMessage(failure, t('common.saveFailed'), t), true),
      );
    },
    [t],
  );

  // Own timer: every new note starts it again.
  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setOpen(false), note.failed ? ERROR_MS : SAVED_MS);
    return () => window.clearTimeout(timer);
  }, [note]);

  return (
    <SaveContext value={report}>
      {children}
      <Snackbar
        open={open}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        sx={{
          bottom: { xs: `calc(${MOBILE_NAV_HEIGHT}px + env(safe-area-inset-bottom) + 8px)`, sm: 24 },
          pointerEvents: 'none',
        }}
        message={note?.text}
        slotProps={{
          content: {
            role: note?.failed ? 'alert' : 'status',
            sx: {
              minWidth: '0 !important',
              flexGrow: 0,
              color: note?.failed ? 'error.light' : 'text.primary',
              backgroundColor: palette.surfaceElevated,
              border: '1px solid',
              borderColor: note?.failed ? 'error.main' : palette.borderStrong,
            },
          },
        }}
      />
    </SaveContext>
  );
}

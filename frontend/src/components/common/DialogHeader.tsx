'use client';

import type { ElementType, ReactNode } from 'react';
import { Box, DialogTitle, IconButton } from '@mui/material';
import { useT } from '@/i18n';
import { CloseIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';

interface DialogHeaderProps {
  title: ReactNode;
  icon?: ElementType;
  // Rule for the X: every dialog with content has it, on all screen sizes. Only plain questions (ConfirmDialog)
  // go without, there the buttons are the answer.
  onClose?: () => void;
  // While saving, when the dialog must not close.
  closeDisabled?: boolean;
}

// Title row of a dialog; also gives the dialog its name for screen readers.
export function DialogHeader({ title, icon: Icon, onClose, closeDisabled = false }: DialogHeaderProps) {
  const t = useT();
  return (
    <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
      {Icon && <Icon aria-hidden sx={{ color: palette.primary }} />}
      <Box component="span" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
        {title}
      </Box>
      {onClose && (
        <IconButton
          aria-label={t('common.close')}
          onClick={onClose}
          disabled={closeDisabled}
          // The larger target must not make the row taller.
          sx={{ width: 40, height: 40, my: -0.5, mr: -1, color: 'text.secondary' }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      )}
    </DialogTitle>
  );
}

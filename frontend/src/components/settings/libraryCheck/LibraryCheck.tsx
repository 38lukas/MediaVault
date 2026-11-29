'use client';

import { useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { ManageSearchIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useT } from '@/i18n';
import { LibraryCheckDialog } from './LibraryCheckDialog';

// Library settings card that opens the library check.
export function LibraryCheckCard() {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: 2,
          p: 2.5,
          borderRadius: 2,
          border: `1px solid ${palette.border}`,
          backgroundColor: palette.surfaceElevated,
        }}
      >
        <Box
          sx={{
            width: 44,
            height: 44,
            flexShrink: 0,
            borderRadius: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: palette.fieldBg,
            border: `1px solid ${palette.borderSubtle}`,
          }}
        >
          <ManageSearchIcon sx={{ color: palette.primary }} />
        </Box>
        <Box sx={{ flex: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            {t('settings.check.title')}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {t('settings.check.description')}
          </Typography>
        </Box>
        <Button variant="outlined" startIcon={<ManageSearchIcon />} onClick={() => setOpen(true)} sx={{ flexShrink: 0 }}>
          {t('settings.check.scan')}
        </Button>
      </Box>
      <LibraryCheckDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}

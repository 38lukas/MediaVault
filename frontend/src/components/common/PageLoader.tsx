'use client';

import { Box, CircularProgress } from '@mui/material';
import { useT } from '@/i18n';

// Centered spinner shown while a page is loading or mounting; same look as the other pages' loaders.
export function PageLoader() {
  const t = useT();
  return (
    <Box role="status" aria-label={t('common.loadingAria')} sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
      <CircularProgress />
    </Box>
  );
}

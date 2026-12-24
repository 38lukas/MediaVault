'use client';

import { useRouter } from 'next/navigation';
import { Box, Button, Typography } from '@mui/material';
import { useT } from '@/i18n';
import { palette } from '@/lib/palette';
import { useAppSelector } from '@/redux/hooks';

// Banner shown while viewing a friend's library in read-only mode. Opening the friends page leaves it (FriendViewWatcher).
export function FriendViewBanner() {
  const router = useRouter();
  const t = useT();
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);

  if (!viewingAs) return null;

  return (
    <Box
      sx={{
        mb: 3,
        px: 2,
        py: 1.25,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
        flexWrap: 'wrap',
        borderRadius: 2,
        border: `1px solid ${palette.border}`,
        backgroundColor: palette.selectedBg,
      }}
    >
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        {t('friendView.prefix')}
        <Box component="span" sx={{ color: palette.primary }}>
          {viewingAs}
        </Box>
        {t('friendView.suffix')}
      </Typography>
      <Button variant="contained" size="small" onClick={() => router.push('/friends')}>
        {t('friendView.exit')}
      </Button>
    </Box>
  );
}

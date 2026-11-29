'use client';

import { Box, CircularProgress, Stack, Typography } from '@mui/material';
import { useT } from '@/i18n';
import { useGetLinkedAccountsQuery } from '@/redux/api';
import { useAppSelector } from '@/redux/hooks';
import { ConnectionCard } from './ConnectionCard';
import { IgnoredCard } from './IgnoredCard';
import { SettingsCard } from './SettingsCard';

// Settings → Steam Sync: connection, sync settings and the ignore list.
export function SteamSyncSection() {
  const t = useT();
  const username = useAppSelector((state) => state.auth.username);
  const { data: accounts, isLoading } = useGetLinkedAccountsQuery(undefined, { skip: !username });
  const steam = accounts?.find((account) => account.provider === 'steam');

  if (isLoading && !accounts) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress size={28} />
      </Box>
    );
  }

  return (
    <Stack spacing={2.5} sx={{ flex: 1, minWidth: 0 }}>
      <Box>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          {t('steam.title')}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('steam.intro')}
        </Typography>
      </Box>
      <ConnectionCard steam={steam} />
      {steam && <SettingsCard key={steam.account_id} steam={steam} />}
      {steam && <IgnoredCard />}
    </Stack>
  );
}

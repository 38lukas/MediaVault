'use client';

import type { ReactNode } from 'react';
import { Button } from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { useT } from '@/i18n';
import { useGetLinkedAccountsQuery, type LinkedAccount } from '@/redux/api';
import { SettingGroup, SettingRow } from '../parts';
import { useSettingsPage } from '../useSettingsPage';

// The linked Steam account, or undefined while nothing is connected.
export function useSteamAccount() {
  const { data: accounts, isLoading } = useGetLinkedAccountsQuery();
  return { steam: accounts?.find((account) => account.provider === 'steam'), isLoading };
}

// Content that needs a connected account; without one it leads to the connection page.
export function SteamConnected({ children }: { children: (steam: LinkedAccount) => ReactNode }) {
  const t = useT();
  const { linkTo } = useSettingsPage();
  const { steam, isLoading } = useSteamAccount();
  if (steam) return children(steam);
  if (isLoading) return <Loader label={t('loading.steam')} size="section" />;
  return (
    <SettingGroup>
      <SettingRow
        title={t('settings.steam.notConnected')}
        note={t('settings.steam.notConnectedHint')}
        control={
          <Button variant="outlined" {...linkTo('steam-connection')}>
            {t('steam.connection.connect')}
          </Button>
        }
      />
    </SettingGroup>
  );
}

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Box, Paper } from '@mui/material';
import { SectionDivider } from '@/components/common/SectionDivider';
import { AccountSection } from '@/components/settings/AccountSection';
import { AppearanceSection } from '@/components/settings/AppearanceSection';
import { GeneralSection } from '@/components/settings/GeneralSection';
import { SteamSyncSection } from '@/components/settings/steamSync/SteamSyncSection';
import { ProfileSection } from '@/components/settings/ProfileSection';
import { SettingsSidebar } from '@/components/settings/SettingsSidebar';
import { useT } from '@/i18n';
import { palette } from '@/lib/palette';
import { useAppSelector } from '@/redux/hooks';

// Settings page with account, profile, appearance, library and Steam sync sections
export default function SettingsPage() {
  const router = useRouter();
  const t = useT();
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const activeSection = useAppSelector((state) => state.settings.activeSection);

  useEffect(() => {
    if (viewingAs) {
      router.replace('/');
    }
  }, [viewingAs, router]);

  if (viewingAs) return null;

  return (
    <>
      <SectionDivider label={t('settings.title')} />
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          gap: { xs: 2, sm: 3 },
          alignItems: { xs: 'stretch', sm: 'flex-start' },
        }}
      >
        <SettingsSidebar />
        <Paper
          sx={{
            flex: 1,
            minWidth: 0,
            p: { xs: 2, sm: 3 },
            borderRadius: 2,
            backgroundImage: 'none',
            backgroundColor: palette.surface,
            border: `1px solid ${palette.border}`,
          }}
        >
          {activeSection === 'account' ? (
            <AccountSection />
          ) : activeSection === 'profile' ? (
            <ProfileSection />
          ) : activeSection === 'general' ? (
            <GeneralSection />
          ) : activeSection === 'steam' ? (
            <SteamSyncSection />
          ) : (
            <AppearanceSection />
          )}
        </Paper>
      </Box>
    </>
  );
}

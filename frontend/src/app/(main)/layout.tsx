import { Box, Container } from '@mui/material';
import { SecretAchievements } from '@/components/achievements/SecretAchievements';
import { AmbientBackground } from '@/components/ambient/AmbientBackground';
import { AppHeader } from '@/components/layout/AppHeader';
import { FriendViewBanner } from '@/components/layout/FriendViewBanner';
import { PlaytimeAutoSync } from '@/components/steam/PlaytimeAutoSync';
import { MediaModal } from '@/components/media/mediaModal/MediaModal';
import { SteamSyncDialog } from '@/components/steam/SteamSyncDialog';
import { AuthGate } from '@/components/auth/AuthGate';
import { MOBILE_NAV_HEIGHT } from '@/lib/theme';

// Authenticated shell with header, friend banner, media modal, Steam sync and its review dialog,
// plus the app-wide secret achievement listeners.
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <SecretAchievements>
        <AmbientBackground />
        <Container maxWidth="xl" sx={{
            py: { xs: 2, md: 4 },
            // Keep content clear of the fixed phone bottom nav.
            pb: { xs: `calc(${MOBILE_NAV_HEIGHT + 24}px + env(safe-area-inset-bottom))`, sm: 4 },
          }}>
          <FriendViewBanner />
          <AppHeader />
          <MediaModal />
          <PlaytimeAutoSync />
          <SteamSyncDialog />
          <Box component="main">{children}</Box>
        </Container>
      </SecretAchievements>
    </AuthGate>
  );
}

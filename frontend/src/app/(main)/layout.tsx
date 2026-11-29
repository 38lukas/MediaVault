import { Container } from '@mui/material';
import { SecretAchievements } from '@/components/achievements/SecretAchievements';
import { AppHeader } from '@/components/common/AppHeader';
import { FriendViewBanner } from '@/components/common/FriendViewBanner';
import { PlaytimeAutoSync } from '@/components/common/PlaytimeAutoSync';
import { MediaModal } from '@/components/media/mediaModal/MediaModal';
import { SteamSyncDialog } from '@/components/steam/SteamSyncDialog';
import { AuthGate } from '@/components/user/AuthGate';

// Authenticated shell with header, friend banner, media modal, Steam sync and its review dialog,
// plus the app-wide secret achievement listeners.
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <SecretAchievements>
        <Container maxWidth="xl" sx={{ py: 4 }}>
          <FriendViewBanner />
          <AppHeader />
          <MediaModal />
          <PlaytimeAutoSync />
          <SteamSyncDialog />
          {children}
        </Container>
      </SecretAchievements>
    </AuthGate>
  );
}

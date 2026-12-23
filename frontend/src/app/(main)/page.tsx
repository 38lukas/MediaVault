'use client';

import { Alert, Box, Stack, Typography } from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { SectionDivider } from '@/components/common/SectionDivider';
import { Achievements } from '@/components/profile/Achievements';
import { FavoriteMedia } from '@/components/profile/favorites/FavoriteMedia';
import { FinishedStats } from '@/components/profile/stats/FinishedStats';
import { Avatar } from '@/components/profile/Avatar';
import { ProfileBackground } from '@/components/profile/backgrounds/ProfileBackground';
import { AvatarFrame } from '@/components/profile/frames/AvatarFrame';
import { ProfileHighlights } from '@/components/profile/stats/ProfileHighlights';
import { RatingDistributionChart } from '@/components/profile/stats/RatingDistributionChart';
import { RecentActivity } from '@/components/profile/activity/RecentActivity';
import { StatusStats } from '@/components/profile/stats/StatusStats';
import { YearRecapSection } from '@/components/profile/YearRecapSection';
import { palette } from '@/lib/palette';
import { useAppSelector } from '@/redux/hooks';
import { useGetProfileStatsQuery } from '@/redux/api';
import { getApiErrorMessage } from '@/utils/apiError';
import { useT } from '@/i18n';
import type { ProfileSectionId } from '@/types/profile';

// Home/profile page with stats, avatar, and recent activity
export default function ProfilePage() {
  const t = useT();
  const username = useAppSelector((state) => state.auth.username);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const displayName = viewingAs ?? username;
  const { data, isLoading, isError, error } = useGetProfileStatsQuery(undefined, {
    skip: !username,
  });
  // The profile owner's choice of hidden elements comes with the stats, so anyone who opens this profile
  // (a friend too) sees it as the owner configured it.
  const hiddenSections = data?.hidden_sections ?? [];
  const show = (id: ProfileSectionId) => !hiddenSections.includes(id);
  const errorMessage = getApiErrorMessage(error, t('profile.loadFailed'), t);

  return (
    <>
      <SectionDivider label={t('profile.title')} />

      {isLoading && (
        <Loader label={t('loading.profile')} />
      )}

      {isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {errorMessage}
        </Alert>
      )}

      {data && (
        <Stack spacing={{ xs: 3, md: 5 }}>
          {(show('avatar') || show('rating') || show('achievements')) && (
            <Box
              sx={{
                display: 'grid',
                // Profile across the full width, below it the rating chart and achievements (6 or 8 icons wide).
                // Phones, or with one of the two hidden: a single column.
                gridTemplateColumns: {
                  xs: 'minmax(0, 1fr)',
                  ...(show('rating') && show('achievements') && {
                    md: 'minmax(0, 1fr) 440px',
                    lg: 'minmax(0, 1fr) 588px',
                  }),
                },
                alignItems: 'start',
                columnGap: { md: 4, lg: 6 },
                rowGap: { xs: 3, md: 4 },
                p: { xs: 2, sm: 2.5, md: 3.5 },
                borderRadius: 3,
                border: `1px solid ${palette.border}`,
                backgroundColor: palette.surface,
                position: 'relative',
                overflow: 'hidden',
                // Keeps the small labels readable on bright scenes.
                ...(data.profile_background && { textShadow: '0 1px 4px rgba(0,0,0,0.8)' }),
                // Content sits above the animated background.
                '& > :not([data-profile-bg])': { position: 'relative', zIndex: 1 },
              }}
            >
              <ProfileBackground id={data.profile_background} />
              {show('avatar') && (
                <Box
                  sx={{
                    gridColumn: '1 / -1',
                    display: 'flex',
                    // Phones: centered avatar with the name and highlights below it.
                    flexDirection: { xs: 'column', sm: 'row' },
                    alignItems: 'center',
                    gap: { xs: 2, sm: 3, lg: 4 },
                    minWidth: 0,
                  }}
                >
                  <AvatarFrame id={data.profile_avatar_frame}>
                    <Avatar username={displayName} readOnly={Boolean(viewingAs)} />
                  </AvatarFrame>
                  <Box
                    sx={{
                      flex: { sm: 1 },
                      display: 'flex',
                      flexDirection: { xs: 'column', md: 'row' },
                      alignItems: { xs: 'center', sm: 'stretch', md: 'center' },
                      gap: { xs: 2, md: 4, lg: 6 },
                      minWidth: 0,
                      maxWidth: '100%',
                      '& > :last-child': { flex: { md: '1 0 auto' } },
                    }}
                  >
                    {displayName && (
                      <Typography
                        variant="h3"
                        component="h1"
                        sx={{
                          fontWeight: 700,
                          color: palette.primary,
                          lineHeight: 1.1,
                          minWidth: 0,
                          overflowWrap: 'anywhere',
                          textAlign: { xs: 'center', sm: 'left' },
                          fontSize: { xs: '2rem', sm: '3rem' },
                        }}
                      >
                        {displayName}
                      </Typography>
                    )}
                    <ProfileHighlights highlights={data.highlights} />
                  </Box>
                </Box>
              )}
              {show('rating') && (
                <RatingDistributionChart
                  distribution={data.rating_distribution}
                  unratedCount={data.unrated_count}
                />
              )}
              {show('achievements') && data.achievement_summary && (
                <Achievements achievements={data.achievements} summary={data.achievement_summary} />
              )}
            </Box>
          )}
          {(show('finished_all_time') || show('finished_year')) && (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
                columnGap: 5,
                rowGap: 3,
              }}
            >
              {show('finished_all_time') && (
                <FinishedStats label={t('profile.finishedAllTime')} finished={data.finished} />
              )}
              {show('finished_year') && (
                <FinishedStats
                  label={t('profile.finishedInYear', { year: data.finished_year })}
                  finished={data.finished_this_year}
                />
              )}
            </Box>
          )}
          {show('statuses') && <StatusStats counts={data.status_counts} />}
          {show('favorites') && (
            <FavoriteMedia favorites={data.favorites} readOnly={Boolean(viewingAs)} />
          )}
          {show('recent_activity') && <RecentActivity items={data.recent_activity} />}
          {show('replay') && <YearRecapSection />}
        </Stack>
      )}
    </>
  );
}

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
import { useLocale, useT } from '@/i18n';
import { averageStars } from '@/utils/rating';
import type { ProfileSectionId } from '@/types/profile';

// Home/profile page with stats, avatar, and recent activity
export default function ProfilePage() {
  const t = useT();
  const locale = useLocale();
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
  const averageRating = data ? averageStars(data.rating_distribution) : null;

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
                // Wide: profile, rating chart and achievements in one row. Medium: rating chart under the
                // profile with achievements on the right. Narrow: stacked.
                gridTemplateColumns: {
                  xs: 'minmax(0, 1fr)',
                  md: 'minmax(0, 1fr) auto',
                  xl: 'auto auto auto',
                },
                gridTemplateAreas: {
                  xs: '"profile" "rating" "achievements"',
                  md: '"profile achievements" "rating achievements"',
                  xl: '"profile rating achievements"',
                },
                justifyContent: { xl: 'space-between' },
                alignItems: 'start',
                columnGap: 4,
                rowGap: { xs: 3, md: 4 },
                p: { xs: 2, sm: 2.5, md: 3.5 },
                borderRadius: 3,
                border: `1px solid ${palette.border}`,
                backgroundColor: palette.surface,
                position: 'relative',
                overflow: 'hidden',
                // Content sits above the animated background.
                '& > :not([data-profile-bg])': { position: 'relative', zIndex: 1 },
              }}
            >
              <ProfileBackground id={data.profile_background} />
              {show('avatar') && (
                <Box
                  sx={{
                    gridArea: 'profile',
                    display: 'flex',
                    // Phones: centered avatar with the name and highlights below it.
                    flexDirection: { xs: 'column', sm: 'row' },
                    alignItems: { xs: 'center', sm: 'flex-start' },
                    gap: { xs: 2, sm: 3 },
                    minWidth: 0,
                  }}
                >
                  <AvatarFrame id={data.profile_avatar_frame}>
                    <Avatar username={displayName} readOnly={Boolean(viewingAs)} />
                  </AvatarFrame>
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: { xs: 'center', sm: 'stretch' }, gap: 1.5, minWidth: 0, maxWidth: '100%' }}>
                    {displayName && (
                      <Typography
                        variant="h3"
                        component="h1"
                        sx={{
                          fontWeight: 700,
                          color: palette.primary,
                          // Tight line height and a small pull-up so the letters start at the avatar's top edge.
                          lineHeight: 1,
                          mt: '-0.1em',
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
                <Box
                  sx={{
                    gridArea: 'rating',
                    justifySelf: { xs: 'stretch', sm: 'start' },
                    minWidth: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 1.25,
                  }}
                >
                  <RatingDistributionChart
                    distribution={data.rating_distribution}
                    unratedCount={data.unrated_count}
                  />
                  {averageRating != null && (
                    <Typography
                      variant="body1"
                      component="p"
                      sx={{ fontWeight: 600, color: palette.primary, whiteSpace: 'nowrap' }}
                    >
                      {t('profile.averageRating', {
                        value: averageRating.toLocaleString(locale, {
                          minimumFractionDigits: 1,
                          maximumFractionDigits: 1,
                        }),
                      })}
                    </Typography>
                  )}
                </Box>
              )}
              {show('achievements') && data.achievement_summary && (
                <Box
                  sx={{
                    gridArea: 'achievements',
                    alignSelf: { md: 'center', xl: 'start' },
                    justifySelf: { xs: 'stretch', md: 'end' },
                    minWidth: 0,
                  }}
                >
                  <Achievements achievements={data.achievements} summary={data.achievement_summary} />
                </Box>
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

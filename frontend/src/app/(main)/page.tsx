'use client';

import { Alert, Box, CircularProgress, Stack, Typography } from '@mui/material';
import { SectionDivider } from '@/components/common/SectionDivider';
import { Achievements } from '@/components/profile/Achievements';
import { FavoriteMedia } from '@/components/profile/FavoriteMedia';
import { FinishedStats } from '@/components/profile/FinishedStats';
import { Avatar } from '@/components/profile/Avatar';
import { RatingDistributionChart } from '@/components/profile/RatingDistributionChart';
import { RecentActivity } from '@/components/profile/RecentActivity';
import { YearReplaySection } from '@/components/profile/YearReplaySection';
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
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      )}

      {isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {errorMessage}
        </Alert>
      )}

      {data && (
        <Stack spacing={5}>
          {(show('avatar') || show('rating') || show('achievements')) && (
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                columnGap: 6,
                rowGap: 4,
                p: { xs: 2.5, md: 3.5 },
                borderRadius: 3,
                border: `1px solid ${palette.border}`,
                backgroundColor: palette.surface,
              }}
            >
              {show('avatar') && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, minWidth: 0, alignSelf: 'center' }}>
                  <Avatar username={displayName} readOnly={Boolean(viewingAs)} />
                  {displayName && (
                    <Typography
                      variant="h3"
                      component="h1"
                      sx={{
                        fontWeight: 700,
                        color: palette.primary,
                        lineHeight: 1.15,
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {displayName}
                    </Typography>
                  )}
                </Box>
              )}
              {show('rating') && (
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.25 }}>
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
              {show('achievements') && <Achievements achievements={data.achievements} />}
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
          {show('favorites') && (
            <FavoriteMedia favorites={data.favorites} readOnly={Boolean(viewingAs)} />
          )}
          {show('recent_activity') && <RecentActivity items={data.recent_activity} />}
          {show('replay') && <YearReplaySection />}
        </Stack>
      )}
    </>
  );
}

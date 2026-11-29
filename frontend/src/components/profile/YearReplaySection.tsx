'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material';
import { ReplayYearSelect } from '@/components/replay/ReplayYearSelect';
import { PlayCircleOutlineOutlinedIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useGetYearReplayQuery } from '@/redux/api';
import { getApiErrorMessage } from '@/utils/apiError';
import { useT } from '@/i18n';
import { latestReplayYear, runningYear } from '@/utils/replay';

// Small number + label pill on the replay teaser card.
function TeaserStat({ value, label }: { value: number; label: string }) {
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'baseline',
        gap: 0.75,
        px: 1.5,
        py: 0.75,
        borderRadius: 1.5,
        border: `1px solid ${palette.borderSubtle}`,
        backgroundColor: 'rgba(0,0,0,0.25)',
      }}
    >
      <Typography component="span" sx={{ fontWeight: 700, fontSize: '1.25rem', color: palette.primary }}>
        {value}
      </Typography>
      <Typography component="span" variant="body2" color="text.secondary">
        {label}
      </Typography>
    </Box>
  );
}

// Profile section below recent activity: pick a year and open its replay slideshow.
export function YearReplaySection() {
  const t = useT();
  const [year, setYear] = useState(latestReplayYear);
  const { data, isFetching, isError, error } = useGetYearReplayQuery(year);
  const replay = data?.year === year ? data : undefined;

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2, mt: 1 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, letterSpacing: 0.4, whiteSpace: 'nowrap' }}>
          {t('replay.title')}
        </Typography>
        <ReplayYearSelect
          id="profile-replay-year"
          year={year}
          years={data?.available_years}
          onChange={setYear}
        />
        <Box sx={{ flex: 1, height: '1px', backgroundColor: palette.borderStrong }} />
      </Box>

      {isError && (
        <Alert severity="error">{getApiErrorMessage(error, t('replay.loadFailed'), t)}</Alert>
      )}

      {!isError && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 3,
            px: { xs: 2.5, sm: 4 },
            py: 3,
            borderRadius: 3,
            border: `1px solid ${palette.border}`,
            background: `radial-gradient(120% 140% at 0% 0%, color-mix(in srgb, ${palette.primary} 22%, transparent), transparent 60%), ${palette.surface}`,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="h3"
              component="p"
              sx={{ fontWeight: 800, color: palette.primary, lineHeight: 1, mb: 0.5 }}
            >
              {year}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              {t('replay.teaser')}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, minHeight: 40, alignItems: 'center' }}>
              {replay ? (
                <>
                  <TeaserStat value={replay.active_total} label={t('replay.titlesLogged')} />
                  <TeaserStat value={replay.finished.total} label={t('replay.finished')} />
                  <TeaserStat value={replay.logged_days} label={t('replay.activeDays')} />
                </>
              ) : (
                isFetching && <CircularProgress size={22} />
              )}
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
              {t('replay.unlocks', { year: runningYear(), next: runningYear() + 1 })}
            </Typography>
          </Box>
          <Button
            component={Link}
            href={`/replay?year=${year}`}
            variant="contained"
            size="large"
            startIcon={<PlayCircleOutlineOutlinedIcon />}
          >
            {t('replay.start')}
          </Button>
        </Box>
      )}
    </Box>
  );
}

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Alert, Box, Button, Skeleton, Typography } from '@mui/material';
import { SectionDivider } from '@/components/common/SectionDivider';
import { RecapYearSelect } from '@/components/recap/RecapYearSelect';
import { PlayCircleOutlineOutlinedIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useGetYearRecapQuery } from '@/redux/api';
import { getApiErrorMessage } from '@/utils/apiError';
import { useT } from '@/i18n';
import { latestRecapYear, runningYear } from '@/utils/recap';

// Small number + label pill on the recap teaser card.
function TeaserStat({ value, label }: { value?: number; label: string }) {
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
        {value ?? <Skeleton width="1.6em" />}
      </Typography>
      <Typography component="span" variant="body2" color="textSecondary">
        {label}
      </Typography>
    </Box>
  );
}

// Profile section below recent activity: pick a year and open its recap slideshow.
export function YearRecapSection() {
  const t = useT();
  const [year, setYear] = useState(latestRecapYear);
  const { data, isFetching, isError, error } = useGetYearRecapQuery(year);

  return (
    <Box>
      <SectionDivider
        label={t('recap.title')}
        endAction={<RecapYearSelect year={year} years={data?.available_years} onChange={setYear} />}
      />

      {isError && (
        <Alert severity="error">{getApiErrorMessage(error, t('recap.loadFailed'), t)}</Alert>
      )}

      {!isError && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: { xs: 2, sm: 3 },
            px: { xs: 2, sm: 4 },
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
            <Typography color="textSecondary" sx={{ mb: 2 }}>
              {t('recap.teaser')}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, opacity: data && isFetching ? 0.5 : 1, transition: 'opacity 150ms' }}>
              {/* Another year keeps the old numbers, dimmed, until its own are there. */}
              <TeaserStat value={data?.active_total} label={t('recap.titlesLogged')} />
              <TeaserStat value={data?.finished.total} label={t('recap.finished')} />
              <TeaserStat value={data?.logged_days} label={t('recap.activeDays')} />
            </Box>
            <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 1.5 }}>
              {t('recap.unlocks', { year: runningYear(), next: runningYear() + 1 })}
            </Typography>
          </Box>
          <Button
            component={Link}
            href={`/recap?year=${year}`}
            variant="contained"
            size="large"
            sx={{ width: { xs: '100%', sm: 'auto' }, minHeight: 48 }}
            startIcon={<PlayCircleOutlineOutlinedIcon />}
          >
            {t('recap.start')}
          </Button>
        </Box>
      )}
    </Box>
  );
}

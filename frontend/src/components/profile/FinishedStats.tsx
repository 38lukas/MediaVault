'use client';

import { Box, Typography } from '@mui/material';
import { SectionDivider } from '@/components/common/SectionDivider';
import { useT } from '@/i18n';
import { mediaPluralLabel } from '@/i18n/labels';
import { palette } from '@/lib/palette';
import type { FinishedCounts } from '@/types/profile';

// Per-type rows shown next to the all-time finished total (media type for the label).
const TYPE_ROWS: { key: keyof Omit<FinishedCounts, 'total'>; mediaType: string }[] = [
  { key: 'game', mediaType: 'Game' },
  { key: 'dlc', mediaType: 'DLC' },
  { key: 'movie', mediaType: 'Movie' },
  { key: 'series', mediaType: 'Series' },
  { key: 'anime', mediaType: 'Anime' },
  { key: 'book', mediaType: 'Book' },
];

interface FinishedStatsProps {
  label: string;
  finished: FinishedCounts;
}

// Finished counts: total plus per media type.
export function FinishedStats({ label, finished }: FinishedStatsProps) {
  const t = useT();
  return (
    <Box sx={{ flex: '1 1 28rem', minWidth: 0 }}>
      <SectionDivider label={label} />

      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'baseline',
            gap: 1,
            px: 2,
            py: 1.25,
            borderRadius: 1.5,
            border: `1px solid ${palette.border}`,
            backgroundColor: palette.surface,
          }}
        >
          <Typography
            variant="h5"
            component="span"
            sx={{ fontWeight: 700, color: palette.primary, lineHeight: 1.2 }}
          >
            {finished.total}
          </Typography>
          <Typography
            variant="h5"
            component="span"
            sx={{ fontWeight: 400, color: palette.primary, lineHeight: 1.2 }}
          >
            {t('profile.total')}
          </Typography>
        </Box>

        {TYPE_ROWS.map(({ key, mediaType }) => (
          <Box
            key={key}
            sx={{
              display: 'inline-flex',
              alignItems: 'baseline',
              gap: 0.6,
              px: 1.1,
              py: 0.65,
              borderRadius: 1.5,
              border: `1px solid ${palette.borderSubtle}`,
              backgroundColor: palette.fieldBg,
            }}
          >
            <Typography
              variant="body1"
              component="span"
              sx={{ fontWeight: 600, color: palette.textOnDark, lineHeight: 1.2 }}
            >
              {finished[key]}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {mediaPluralLabel(t, mediaType)}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

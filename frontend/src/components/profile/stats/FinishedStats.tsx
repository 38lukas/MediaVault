'use client';

import { useState } from 'react';
import { Box } from '@mui/material';
import { PillSelect } from '@/components/common/PillSelect';
import { SectionDivider } from '@/components/common/SectionDivider';
import { useT } from '@/i18n';
import { mediaPluralLabel } from '@/i18n/labels';
import type { FinishedCounts, ProfileStats } from '@/types/profile';
import { palette } from '@/lib/palette';
import { StatPanel } from './StatPanel';

// Media types next to the finished total, in fading shades of the accent (share in percent), so they
// are not mistaken for the status colors beside them.
const TYPE_ROWS: { key: keyof Omit<FinishedCounts, 'total'>; mediaType: string; shade: number }[] = [
  { key: 'game', mediaType: 'Game', shade: 100 },
  { key: 'dlc', mediaType: 'DLC', shade: 84 },
  { key: 'movie', mediaType: 'Movie', shade: 68 },
  { key: 'series', mediaType: 'Series', shade: 52 },
  { key: 'anime', mediaType: 'Anime', shade: 38 },
  { key: 'book', mediaType: 'Book', shade: 26 },
];

interface FinishedStatsProps {
  stats: Pick<ProfileStats, 'finished' | 'finished_this_year' | 'finished_year' | 'finished_by_year'>;
  // The owner can hide either one; at least one is visible.
  showAllTime: boolean;
  showYears: boolean;
}

// Finished counts, total plus per media type: all time, or one year picked on the right.
export function FinishedStats({ stats, showAllTime, showYears }: FinishedStatsProps) {
  const t = useT();
  const [selected, setSelected] = useState<number | 'all' | null>(null);
  const { finished: allTime, finished_this_year, finished_year } = stats;
  // An older backend sends only the running year.
  const byYear: Record<string, FinishedCounts> =
    stats.finished_by_year ?? (finished_this_year.total > 0 ? { [finished_year]: finished_this_year } : {});
  const years = showYears ? Object.keys(byYear).map(Number).sort((a, b) => b - a) : [];
  const options = [
    ...(showAllTime ? [{ value: 'all' as const, label: t('profile.allTime') }] : []),
    ...years.map((year) => ({ value: year, label: String(year) })),
  ];
  // The first visible one: all time, or the latest year when all time is hidden.
  const period = (options.find((option) => option.value === selected) ?? options[0])?.value;
  const finished = period === 'all' ? allTime : period != null ? byYear[period] : finished_this_year;

  return (
    <Box sx={{ minWidth: 0 }}>
      <SectionDivider
        label={t('profile.finished')}
        endAction={
          years.length > 0 && period != null && (
            <PillSelect<number | 'all'>
              value={period}
              options={options}
              onChange={setSelected}
              ariaLabel={t('profile.period')}
            />
          )
        }
      />

      <StatPanel
        total={finished.total}
        totalLabel={t('profile.total')}
        parts={TYPE_ROWS.map(({ key, mediaType, shade }) => ({
          key,
          value: finished[key],
          label: mediaPluralLabel(t, mediaType),
          color: `color-mix(in srgb, ${palette.primary} ${shade}%, ${palette.surface})`,
        }))}
      />
    </Box>
  );
}

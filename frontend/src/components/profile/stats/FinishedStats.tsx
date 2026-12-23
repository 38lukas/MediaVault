'use client';

import { useState } from 'react';
import { Box } from '@mui/material';
import { PillSelect } from '@/components/common/PillSelect';
import { SectionDivider } from '@/components/common/SectionDivider';
import { useT } from '@/i18n';
import { mediaPluralLabel } from '@/i18n/labels';
import type { FinishedCounts, ProfileStats } from '@/types/profile';
import { StatTile, StatTiles } from './StatTiles';

// Per-type rows shown next to the finished total (media type for the label).
const TYPE_ROWS: { key: keyof Omit<FinishedCounts, 'total'>; mediaType: string }[] = [
  { key: 'game', mediaType: 'Game' },
  { key: 'dlc', mediaType: 'DLC' },
  { key: 'movie', mediaType: 'Movie' },
  { key: 'series', mediaType: 'Series' },
  { key: 'anime', mediaType: 'Anime' },
  { key: 'book', mediaType: 'Book' },
];

interface FinishedStatsProps {
  stats: Pick<ProfileStats, 'finished' | 'finished_this_year' | 'finished_year' | 'finished_by_year'>;
}

// Finished counts, total plus per media type: all time, or one year picked on the right.
export function FinishedStats({ stats }: FinishedStatsProps) {
  const t = useT();
  const [selected, setSelected] = useState<number | 'all'>('all');
  const { finished: allTime, finished_this_year, finished_year } = stats;
  // An older backend sends only the running year.
  const byYear: Record<string, FinishedCounts> =
    stats.finished_by_year ?? (finished_this_year.total > 0 ? { [finished_year]: finished_this_year } : {});
  const years = Object.keys(byYear).map(Number).sort((a, b) => b - a);
  const period = selected !== 'all' && byYear[selected] ? selected : 'all';
  const finished = period === 'all' ? allTime : byYear[period];

  return (
    <Box sx={{ minWidth: 0 }}>
      <SectionDivider
        label={t('profile.finished')}
        endAction={
          years.length > 0 && (
            <PillSelect
              value={period}
              options={[
                { value: 'all', label: t('profile.allTime') },
                ...years.map((year) => ({ value: year, label: String(year) })),
              ]}
              onChange={setSelected}
              ariaLabel={t('profile.period')}
            />
          )
        }
      />

      <StatTiles>
        <StatTile total value={finished.total} label={t('profile.total')} span={{ xs: 3, sm: 2 }} />
        {TYPE_ROWS.map(({ key, mediaType }) => (
          <StatTile key={key} value={finished[key]} label={mediaPluralLabel(t, mediaType)} />
        ))}
      </StatTiles>
    </Box>
  );
}

'use client';

import { useRef, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { SectionDivider } from '@/components/common/SectionDivider';
import { useT } from '@/i18n';
import { palette } from '@/lib/palette';
import { type Achievement, type AchievementCategory } from '@/types/profile';
import { InfoHint } from '../AchievementParts';
import { SeasonsHelp } from '../HelpTooltips';
import { useUnlockSecret } from '../SecretAchievements';
import { AchievementCard } from './AchievementCard';

export function CategorySection({
  category,
  list,
  counts,
  grouped,
}: {
  category: AchievementCategory;
  list: Achievement[];
  counts: { unlocked: number; total: number };
  grouped: boolean;
}) {
  const t = useT();
  const [collapsed, setCollapsed] = useState(false);
  const header = (
    <SectionDivider
      label={t(`achievementCategory.${category}`)}
      count={`${counts.unlocked}/${counts.total}`}
      collapsed={collapsed}
      onLabelClick={() => setCollapsed((value) => !value)}
      endAction={
        category === 'seasons' ? <InfoHint content={<SeasonsHelp />} label={t('achievementCategory.seasons')} /> : undefined
      }
    />
  );

  if (collapsed) {
    return <Box component="section">{header}</Box>;
  }

  if (category === 'seasons' && grouped) {
    const years = [...new Set(list.map((a) => a.year ?? 0))].sort((a, b) => b - a);
    const currentYear = new Date().getFullYear();
    return (
      <Box component="section">
        {header}
        <Box sx={{ display: 'grid', gap: 2.5 }}>
          {years.map((year) => (
            <Box key={year}>
              <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1 }}>
                <Typography sx={{ fontWeight: 900, fontSize: '1.05rem' }}>{year}</Typography>
                <Typography
                  variant="caption"
                  sx={{ fontWeight: 700, color: year === currentYear ? palette.primary : 'rgba(255,255,255,0.4)' }}
                >
                  {year === currentYear ? t('achievements.seasonRunning') : t('achievements.seasonClosed')}
                </Typography>
              </Box>
              <CardGrid list={list.filter((a) => a.year === year)} />
            </Box>
          ))}
        </Box>
      </Box>
    );
  }

  return (
    <Box component="section">
      {header}
      <CardGrid list={list} />
    </Box>
  );
}

export function CardGrid({ list }: { list: Achievement[] }) {
  // Knocking on locked secrets is an easter egg of its own.
  const unlockSecret = useUnlockSecret();
  const knocks = useRef(0);
  const onKnock = () => {
    knocks.current += 1;
    if (knocks.current === 7) unlockSecret('curious');
  };
  return (
    <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fill, minmax(min(300px, 100%), 1fr))' }}>
      {list.map((achievement) => (
        <AchievementCard key={achievement.id} achievement={achievement} onKnock={onKnock} />
      ))}
    </Box>
  );
}

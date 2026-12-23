'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Box, ButtonBase, Typography } from '@mui/material';
import { useT } from '@/i18n';
import { AppsOutlinedIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import type { Achievement, AchievementSummary } from '@/types/profile';
import { AchievementBadge } from '@/components/achievements/AchievementBadge';
import { DarkTooltip, ProgressBar, TrackBadge, TrackTooltipBody } from '@/components/achievements/AchievementParts';
import { latestUnlock, RARITY_STYLE, rankName, showcaseScore, trackState } from '@/components/achievements/catalog';
import { XpHelp } from '@/components/achievements/HelpTooltips';
import { levelRarity } from '@/components/achievements/level';

interface AchievementsProps {
  achievements: Achievement[];
  summary: AchievementSummary;
}

const ICON_SIZE = 60;
const MAX_SLOTS = 16;

// Showcase: rarest unlocked tracks first, then the closest locked ones. Past seasons stay in the overview.
function showcase(achievements: Achievement[]): Achievement[] {
  const year = new Date().getFullYear();
  const pool = achievements.filter((a) => a.category !== 'seasons' || a.year === year);
  const unlocked = pool
    .filter((a) => trackState(a).current)
    .sort(
      (a, b) =>
        showcaseScore(b) - showcaseScore(a) || (latestUnlock(b) ?? '').localeCompare(latestUnlock(a) ?? ''),
    );
  const upcoming = pool
    .filter((a) => {
      const state = trackState(a);
      return !state.current && state.revealed;
    })
    .sort((a, b) => trackState(b).ratio - trackState(a).ratio);
  return [...unlocked, ...upcoming].slice(0, MAX_SLOTS - 1);
}

export function Achievements({ achievements, summary }: AchievementsProps) {
  const t = useT();
  const visible = useMemo(() => showcase(achievements), [achievements]);
  const rarity = levelRarity(summary.level);
  const span = Math.max(1, summary.level_end - summary.level_start);

  return (
    <Box sx={{ containerType: 'inline-size' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, minHeight: 36, mb: 0.5 }}>
        <Typography variant="subtitle2" component="h2" sx={{ fontWeight: 700, letterSpacing: 0.4 }}>
          {t('achievements.title')}
        </Typography>
        <DarkTooltip
          title={<XpHelp summary={summary} />}
        >
          <ButtonBase
            component={Link}
            href="/achievements"
            aria-label={t('achievements.viewAll')}
            sx={{
              display: 'grid',
              gap: 0.4,
              px: 1,
              py: 0.4,
              borderRadius: 1.5,
              textAlign: 'right',
              '&:hover': { backgroundColor: 'rgba(255,255,255,0.06)' },
            }}
          >
            <Typography variant="caption" sx={{ fontWeight: 800, lineHeight: 1.2, color: RARITY_STYLE[rarity].ink }}>
              {t('achievements.level', { level: summary.level })}
              <Box component="span" sx={{ color: 'rgba(255,255,255,0.55)', fontWeight: 600 }}>
                {' · '}
                {rankName(t, summary.level)}
              </Box>
            </Typography>
            <Box sx={{ width: { xs: 96, sm: 120 }, maxWidth: '100%', justifySelf: 'end' }}>
              <ProgressBar ratio={(summary.points - summary.level_start) / span} rarity={rarity} height={3} />
            </Box>
          </ButtonBase>
        </DarkTooltip>
      </Box>

      <Box
        sx={{
          display: 'grid',
          // As many 60px icons as fit, spread over the width.
          gridTemplateColumns: `repeat(auto-fit, minmax(${ICON_SIZE}px, 1fr))`,
          justifyItems: 'center',
          gap: { xs: 1.25, sm: 1.75 },
          pt: 1,
          // Six columns (beside the rating chart on narrow windows): two full rows instead of a ragged third.
          '@container (min-width: 430px) and (max-width: 503px)': {
            '& > :nth-of-type(n + 12):not(:last-child)': { display: 'none' },
          },
        }}
      >
        {visible.map((achievement) => (
          <DarkTooltip key={achievement.id} title={<TrackTooltipBody achievement={achievement} />}>
            <Box sx={{ display: 'inline-flex', transition: 'transform 0.15s ease', '@media (hover: hover)': { '&:hover': { transform: 'scale(1.08)' } } }}>
              <TrackBadge achievement={achievement} size={ICON_SIZE} />
            </Box>
          </DarkTooltip>
        ))}
        <DarkTooltip title={t('achievements.viewAll')}>
          <ButtonBase
            component={Link}
            href="/achievements"
            aria-label={t('achievements.viewAll')}
            sx={{
              width: ICON_SIZE,
              height: ICON_SIZE,
              borderRadius: 2,
              transition: 'transform 0.15s ease',
              '@media (hover: hover)': { '&:hover': { transform: 'scale(1.08)' } },
              '&:hover .all-face': { color: palette.primary },
            }}
          >
            <AchievementBadge rarity={null} size={ICON_SIZE}>
              <Box
                className="all-face"
                sx={{
                  display: 'grid',
                  justifyItems: 'center',
                  color: 'rgba(255,255,255,0.8)',
                  transition: 'color 0.15s ease',
                }}
              >
                <AppsOutlinedIcon sx={{ fontSize: 20 }} />
                <Typography sx={{ fontSize: '0.62rem', fontWeight: 800, lineHeight: 1.1, color: 'inherit' }}>
                  {summary.unlocked}/{summary.total}
                </Typography>
              </Box>
            </AchievementBadge>
          </ButtonBase>
        </DarkTooltip>
      </Box>

    </Box>
  );
}

'use client';

import { type ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { useLocale, useT } from '@/i18n';
import { palette } from '@/lib/palette';
import { panelSx } from '@/lib/theme';
import { type Achievement } from '@/types/profile';
import { AchievementBadge } from '../AchievementBadge';
import {
  DarkTooltip,
  formatDay,
  ProgressBar,
  RarityLabel,
  InfoHint,
  TrackTooltipBody,
  trackTitle,
} from '../AchievementParts';
import { kindIcon, tierDescription, trackState } from '../catalog';
import { AlmostHelp } from '../HelpTooltips';

export function Highlights({ achievements }: { achievements: Achievement[] }) {
  const t = useT();
  const locale = useLocale();
  const almost = achievements
    .map((a) => ({ a, state: trackState(a) }))
    .filter(({ a, state }) => state.revealed && state.next && a.value > 0 && state.ratio < 1)
    .sort((x, y) => y.state.ratio - x.state.ratio)
    .slice(0, 6);
  const recent = achievements
    .flatMap((a) => a.tiers.map((tier, index) => ({ a, tier, index })))
    .filter(({ a, tier }) => tier.unlocked && tier.unlocked_at && trackState(a).revealed)
    .sort((x, y) => (y.tier.unlocked_at ?? '').localeCompare(x.tier.unlocked_at ?? ''))
    .slice(0, 5);

  if (almost.length === 0 && recent.length === 0) return null;

  return (
    <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: recent.length ? '3fr 2fr' : '1fr' } }}>
      {almost.length > 0 && (
        <Panel title={t('achievements.almostThere')} help={<AlmostHelp />}>
          <Box sx={{ display: 'grid', gap: 1.25, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' } }}>
            {almost.map(({ a, state }, index) => (
              <Box key={a.id} sx={{ display: index < 4 ? 'flex' : { xs: 'none', sm: 'flex' }, gap: 1.5, alignItems: 'center', minWidth: 0 }}>
                <DarkTooltip title={<TrackTooltipBody achievement={a} />}>
                  <Box sx={{ display: 'inline-flex' }}>
                    <AchievementBadge
                      rarity={null}
                      icon={kindIcon(a.kind)}
                      size={48}
                      progress={state.ratio}
                      progressRarity={state.next?.rarity}
                    />
                  </Box>
                </DarkTooltip>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                    <Typography variant="body2" noWrap sx={{ fontWeight: 800 }}>
                      {trackTitle(t, a, state.nextIndex)}
                    </Typography>
                    <Typography variant="caption" sx={{ fontWeight: 800, color: palette.textTertiary }}>
                      {t('common.percent', { value: Math.floor(state.ratio * 100) })}
                    </Typography>
                  </Box>
                  <Typography variant="caption" noWrap component="p" sx={{ color: palette.textTertiary, mb: 0.5 }}>
                    {tierDescription(t, locale, a, state.next?.threshold ?? 0)}
                  </Typography>
                  <ProgressBar ratio={state.ratio} rarity={state.next?.rarity ?? null} height={4} />
                </Box>
              </Box>
            ))}
          </Box>
        </Panel>
      )}
      {recent.length > 0 && (
        <Panel title={t('achievements.recent')}>
          <Box sx={{ display: 'grid', gap: 1 }}>
            {recent.map(({ a, tier, index }) => (
              <Box key={`${a.id}-${tier.threshold}`} sx={{ display: 'flex', gap: 1.25, alignItems: 'center', minWidth: 0 }}>
                <AchievementBadge rarity={tier.rarity} icon={kindIcon(a.kind)} size={32} animated={false} />
                <Typography variant="body2" noWrap sx={{ fontWeight: 700, flex: 1, minWidth: 0 }}>
                  {trackTitle(t, a, index)}
                </Typography>
                <RarityLabel rarity={tier.rarity} />
                <Typography variant="caption" sx={{ color: palette.textTertiary, whiteSpace: 'nowrap', minWidth: { xs: 0, sm: 84 }, textAlign: 'right' }}>
                  {formatDay(locale, tier.unlocked_at ?? '')}
                </Typography>
              </Box>
            ))}
          </Box>
        </Panel>
      )}
    </Box>
  );
}

export function Panel({ title, help, children }: { title: string; help?: ReactNode; children: ReactNode }) {
  return (
    <Box
      sx={{
        p: 2,
        ...panelSx,
        minWidth: 0,
      }}
    >
      <Typography
        variant="overline"
        component="h2"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.75,
          color: palette.textTertiary,
          letterSpacing: 1.4,
          lineHeight: 1.4,
          mb: 1.5,
        }}
      >
        {title}
        {help && <InfoHint content={help} label={title} size={14} />}
      </Typography>
      {children}
    </Box>
  );
}


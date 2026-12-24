'use client';

import { useState, type ReactElement, type ReactNode } from 'react';
import { keyframes } from '@emotion/react';
import { Box, ButtonBase, Tooltip, Typography, type TooltipProps } from '@mui/material';
import { isTranslationKey, useLocale, useT } from '@/i18n';
import { InfoOutlinedIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import type { Achievement, AchievementRarity, AchievementTier } from '@/types/profile';
import { AchievementBadge } from './AchievementBadge';
import {
  formatAmount,
  kindIcon,
  RARITY_STYLE,
  tierDescription,
  tierName,
  trackState,
} from './catalog';

// Pink, violet, cyan, yellow. A filter, because an animated text color is repainted every frame.
const rainbowText = keyframes({ from: { filter: 'hue-rotate(0deg)' }, to: { filter: 'hue-rotate(-360deg)' } });

export function formatDay(locale: string, day: string): string {
  return new Date(`${day}T00:00:00`).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Name with the year in front for seasonal tracks.
export function trackTitle(
  t: ReturnType<typeof useT>,
  achievement: Pick<Achievement, 'kind' | 'year'>,
  index: number,
): string {
  const name = tierName(t, achievement.kind, index);
  return achievement.year ? `${achievement.year} · ${name}` : name;
}

export function RarityLabel({ rarity }: { rarity: AchievementRarity }) {
  const t = useT();
  return (
    <Typography
      component="span"
      sx={{
        fontSize: '0.6875rem',
        fontWeight: 800,
        letterSpacing: 0.8,
        textTransform: 'uppercase',
        color: RARITY_STYLE[rarity].ink,
        ...(rarity === 'Mythic' && {
          display: 'inline-block',
          color: '#ff7ad9',
          willChange: 'filter',
          animation: `${rainbowText} 4s linear infinite`,
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        }),
      }}
    >
      {t(`rarity.${rarity}`)}
    </Typography>
  );
}

export function ProgressBar({
  ratio,
  rarity,
  height = 6,
}: {
  ratio: number;
  rarity: AchievementRarity | null;
  height?: number;
}) {
  const color = rarity ? RARITY_STYLE[rarity].ink : palette.primary;
  return (
    <Box
      sx={{
        position: 'relative',
        height,
        borderRadius: 999,
        backgroundColor: 'rgba(255,255,255,0.08)',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          width: `${Math.round(ratio * 1000) / 10}%`,
          borderRadius: 999,
          background:
            rarity === 'Mythic'
              ? 'linear-gradient(90deg, #ff4fd8, #7a5cff, #3de0ff, #ffe14a)'
              : `linear-gradient(90deg, color-mix(in srgb, ${color} 60%, transparent), ${color})`,
          boxShadow: `0 0 8px color-mix(in srgb, ${color} 40%, transparent)`,
          transition: 'width 0.6s ease',
        }}
      />
    </Box>
  );
}

// Progress line: "3,748 h / 5,000 h" plus the bar towards the next tier or bonus star.
export function TrackProgress({ achievement }: { achievement: Achievement }) {
  const t = useT();
  const locale = useLocale();
  const state = trackState(achievement);
  const last = achievement.tiers[achievement.tiers.length - 1].threshold;
  const target = state.next
    ? state.next.threshold
    : achievement.star_step
      ? last + (achievement.stars + 1) * achievement.star_step
      : null;
  if (target === null) return null;
  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.4, gap: 1 }}>
        <Typography variant="caption" sx={{ color: palette.textTertiary, fontSize: '0.6875rem' }}>
          {state.next
            ? t('achievements.next', { name: tierName(t, achievement.kind, state.nextIndex) })
            : t('achievements.starHint', {
                step: formatAmount(t, locale, achievement.kind, achievement.star_step ?? 0),
              })}
        </Typography>
        <Typography
          variant="caption"
          sx={{ color: 'rgba(255,255,255,0.85)', fontWeight: 700, fontSize: '0.6875rem', whiteSpace: 'nowrap' }}
        >
          {formatAmount(t, locale, achievement.kind, achievement.value)} /{' '}
          {formatAmount(t, locale, achievement.kind, target)}
        </Typography>
      </Box>
      <ProgressBar ratio={state.ratio} rarity={state.next ? state.next.rarity : 'Mythic'} />
    </Box>
  );
}

// Tooltip body for a track: shown tier, unlock date and what comes next.
export function TrackTooltipBody({ achievement }: { achievement: Achievement }) {
  const t = useT();
  const locale = useLocale();
  const state = trackState(achievement);

  if (!state.revealed) {
    const hintKey = `achievement.${achievement.kind}.hint`;
    return (
      <Box sx={{ py: 0.25, px: 0.5, maxWidth: 240 }}>
        <Typography variant="body2" sx={{ fontWeight: 700, color: palette.textOnDark }}>
          {t('achievements.secretTitle')}
        </Typography>
        <Typography variant="caption" sx={{ display: 'block', color: palette.textSecondary }}>
          {isTranslationKey(hintKey) ? t('achievements.hint', { hint: t(hintKey) }) : t('achievements.secretHint')}
        </Typography>
        {state.current && (
          <Typography variant="caption" sx={{ display: 'block', mt: 0.5, fontWeight: 700, color: RARITY_STYLE[state.current.rarity].ink }}>
            {t('achievements.foundByFriend')}
          </Typography>
        )}
      </Box>
    );
  }

  const shownIndex = state.currentIndex >= 0 ? state.currentIndex : state.nextIndex;
  const shown = achievement.tiers[shownIndex];
  return (
    <Box sx={{ py: 0.5, px: 0.5, width: { xs: 'auto', sm: 240 }, maxWidth: '100%', display: 'grid', gap: 0.75 }}>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 800, color: palette.textOnDark, lineHeight: 1.25 }}>
            {trackTitle(t, achievement, shownIndex)}
          </Typography>
          <RarityLabel rarity={shown.rarity} />
        </Box>
        <Typography variant="caption" sx={{ display: 'block', color: palette.textSecondary, lineHeight: 1.35 }}>
          {tierDescription(t, locale, achievement, shown.threshold)}
        </Typography>
        <Typography variant="caption" sx={{ display: 'block', color: palette.textTertiary, mt: 0.25 }}>
          {state.current
            ? state.current.unlocked_at
              ? t('achievements.unlockedOn', { date: formatDay(locale, state.current.unlocked_at) })
              : t('achievements.unlocked')
            : t('achievements.locked')}
          {' · '}
          {t('achievements.tierProgress', { tier: state.currentIndex + 1, tiers: achievement.tiers.length })}
        </Typography>
        {achievement.stars > 0 && (
          <Typography variant="caption" sx={{ display: 'block', color: '#ff9cf0', fontWeight: 700 }}>
            ★ {t('achievements.starsEarned', { count: achievement.stars })}
          </Typography>
        )}
      </Box>
      <TrackProgress achievement={achievement} />
    </Box>
  );
}

export function DarkTooltip({
  title,
  children,
  ...props
}: { title: ReactNode; children: ReactElement } & Pick<TooltipProps, 'open' | 'onOpen' | 'onClose' | 'leaveTouchDelay' | 'describeChild'>) {
  return (
    <Tooltip
      {...props}
      arrow
      placement="top"
      enterDelay={60}
      title={title}
      slotProps={{
        tooltip: {
          sx: {
            backgroundColor: 'rgba(22,22,26,0.97)',
            backdropFilter: 'blur(6px)',
            border: `1px solid ${palette.borderStrong}`,
            boxShadow: palette.shadowFloating,
            borderRadius: 2,
          },
        },
        arrow: { sx: { color: 'rgba(22,22,26,0.97)' } },
      }}
    >
      {children}
    </Tooltip>
  );
}

// Badge for a whole track: highest unlocked tier, or the locked next tier with its progress ring.
export function TrackBadge({
  achievement,
  size = 60,
  animated = true,
}: {
  achievement: Achievement;
  size?: number;
  animated?: boolean;
}) {
  const t = useT();
  const state = trackState(achievement);
  const label = state.revealed
    ? trackTitle(t, achievement, state.currentIndex >= 0 ? state.currentIndex : state.nextIndex)
    : t('achievements.secretTitle');
  return (
    <AchievementBadge
      role="img"
      aria-label={label}
      rarity={state.current?.rarity ?? null}
      icon={kindIcon(achievement.kind)}
      secret={!state.revealed}
      size={size}
      progress={state.current ? undefined : state.revealed ? state.ratio : undefined}
      progressRarity={state.next?.rarity}
      stars={achievement.stars}
      animated={animated}
    />
  );
}

// Small tier medallions in a row, each with its own tooltip.
export function TierPips({ achievement }: { achievement: Achievement }) {
  const t = useT();
  const locale = useLocale();
  return (
    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
      {achievement.tiers.map((tier: AchievementTier, index) => (
        <DarkTooltip
          key={tier.threshold}
          title={
            <Box sx={{ p: 0.25, maxWidth: 220 }}>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'baseline', justifyContent: 'space-between' }}>
                <Typography variant="body2" sx={{ fontWeight: 800 }}>
                  {tierName(t, achievement.kind, index)}
                </Typography>
                <RarityLabel rarity={tier.rarity} />
              </Box>
              <Typography variant="caption" sx={{ display: 'block', color: palette.textSecondary }}>
                {tierDescription(t, locale, achievement, tier.threshold)}
              </Typography>
              <Typography variant="caption" sx={{ display: 'block', color: palette.textTertiary }}>
                {tier.unlocked
                  ? tier.unlocked_at
                    ? t('achievements.unlockedOn', { date: formatDay(locale, tier.unlocked_at) })
                    : t('achievements.unlocked')
                  : t('achievements.locked')}
              </Typography>
            </Box>
          }
        >
          <Box sx={{ display: 'inline-flex' }}>
            <AchievementBadge
              rarity={tier.unlocked ? tier.rarity : null}
              size={20}
              animated={false}
              aria-label={tierName(t, achievement.kind, index)}
              sx={{ opacity: tier.unlocked ? 1 : 0.55 }}
            >
              {!tier.unlocked && (
                <Box
                  sx={{
                    width: 5,
                    height: 5,
                    borderRadius: '50%',
                    backgroundColor: RARITY_STYLE[tier.rarity].ink,
                    opacity: 0.8,
                  }}
                />
              )}
            </AchievementBadge>
          </Box>
        </DarkTooltip>
      ))}
    </Box>
  );
}

// Small "i" that shows a help card (HelpTooltips.tsx) on hover, focus or tap.
export function InfoHint({ content, label, size = 15 }: { content: ReactNode; label: string; size?: number }) {
  const [open, setOpen] = useState(false);
  return (
    <DarkTooltip
      title={content}
      describeChild
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      leaveTouchDelay={6000}
    >
      <ButtonBase
        aria-label={label}
        disableRipple
        // A short tap does not count as hovering.
        onClick={() => setOpen(true)}
        sx={{
          // Finger-sized without taking more room.
          p: 1.125,
          m: -1.125,
          verticalAlign: 'middle',
          color: palette.textTertiary,
          cursor: 'help',
          borderRadius: '50%',
          '&:hover': { color: palette.primary },
          '&.Mui-focusVisible': { color: palette.primary, outline: `2px solid ${palette.primary}`, outlineOffset: -6 },
        }}
      >
        <InfoOutlinedIcon sx={{ fontSize: size }} />
      </ButtonBase>
    </DarkTooltip>
  );
}

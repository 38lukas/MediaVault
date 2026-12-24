'use client';

import { memo, useState } from 'react';
import { keyframes } from '@emotion/react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { isTranslationKey, useLocale, useT } from '@/i18n';
import { useIsMobile } from '@/lib/useIsMobile';
import { palette } from '@/lib/palette';
import { type Achievement } from '@/types/profile';
import {
  DarkTooltip,
  formatDay,
  RarityLabel,
  TierPips,
  TrackBadge,
  TrackProgress,
  TrackTooltipBody,
  trackTitle,
} from '../AchievementParts';
import { formatAmount, latestUnlock, RARITY_STYLE, tierDescription, trackState } from '../catalog';
import { EndlessHelp } from '../HelpTooltips';

export const shake = keyframes({
  '0%, 100%': { transform: 'translateX(0)' },
  '20%, 60%': { transform: 'translateX(-4px) rotate(-2deg)' },
  '40%, 80%': { transform: 'translateX(4px) rotate(2deg)' },
});

export const AchievementCard = memo(function AchievementCard({
  achievement,
  onKnock,
}: {
  achievement: Achievement;
  onKnock: () => void;
}) {
  const t = useT();
  const isMobile = useIsMobile();
  const locale = useLocale();
  const [knocking, setKnocking] = useState(0);
  const state = trackState(achievement);
  const rarity = state.current?.rarity ?? null;
  const accent = rarity ? RARITY_STYLE[rarity].ink : null;
  const shownIndex = state.currentIndex >= 0 ? state.currentIndex : state.nextIndex;
  const goal = state.next ?? state.current;
  const recent = latestUnlock(achievement);
  const hintKey = `achievement.${achievement.kind}.hint`;
  const hint = isTranslationKey(hintKey) ? t(hintKey) : t('achievements.secretHint');

  return (
    <Box
      sx={{
        position: 'relative',
        display: 'flex',
        gap: { xs: 1.25, sm: 1.75 },
        p: { xs: 1.25, sm: 1.75 },
        borderRadius: 2.5,
        border: `1px solid ${accent ? `${accent}40` : palette.border}`,
        background: accent
          ? `linear-gradient(135deg, ${accent}14, ${palette.surface} 60%), ${palette.surface}`
          : palette.surface,
        transition: 'transform 0.15s ease, border-color 0.15s ease',
        '@media (hover: hover)': { '&:hover': { transform: 'translateY(-2px)', borderColor: accent ? `${accent}80` : palette.borderStrong } },
        ...(rarity === 'Mythic' && {
          borderColor: 'transparent',
          background: `linear-gradient(${palette.surface}, ${palette.surface}) padding-box, linear-gradient(120deg, #ff4fd8, #7a5cff, #3de0ff, #ffe14a) border-box`,
        }),
      }}
    >
      {state.revealed ? (
        <DarkTooltip title={<TrackTooltipBody achievement={achievement} />}>
          <Box sx={{ pt: 0.25 }}>
            <TrackBadge achievement={achievement} size={isMobile ? 52 : 64} />
          </Box>
        </DarkTooltip>
      ) : (
        <ButtonBase
          aria-label={t('achievements.secretTitle')}
          onClick={() => {
            setKnocking((n) => n + 1);
            onKnock();
          }}
          sx={{ alignSelf: 'flex-start', borderRadius: 2 }}
        >
          <Box key={knocking} sx={{ animation: knocking ? `${shake} 0.4s ease` : undefined }}>
            <TrackBadge achievement={achievement} size={isMobile ? 52 : 64} />
          </Box>
        </ButtonBase>
      )}

      <Box sx={{ flex: 1, minWidth: 0, display: 'grid', gap: 0.75, alignContent: 'start' }}>
        {state.revealed ? (
          <>
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 1 }}>
                <Typography
                  variant="body1"
                  sx={{ fontWeight: 800, lineHeight: 1.2, color: rarity ? palette.textOnDark : palette.textSecondary }}
                >
                  {trackTitle(t, achievement, shownIndex)}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                  {achievement.star_step && (
                    <DarkTooltip
                      title={
                        <EndlessHelp step={formatAmount(t, locale, achievement.kind, achievement.star_step)} />
                      }
                    >
                      <Box
                        component="span"
                        tabIndex={0}
                        aria-label={t('achievements.endless')}
                        sx={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          fontSize: '1.15rem',
                          fontWeight: 800,
                          lineHeight: 1,
                          cursor: 'help',
                          color: '#ff9cf0',
                          outline: 'none',
                          '&:hover, &:focus-visible': { textShadow: '0 0 8px rgba(255,156,240,0.8)' },
                        }}
                      >
                        ∞
                      </Box>
                    </DarkTooltip>
                  )}
                  {rarity && <RarityLabel rarity={rarity} />}
                </Box>
              </Box>
              <Typography variant="caption" component="p" sx={{ color: palette.textTertiary, lineHeight: 1.35 }}>
                {goal ? tierDescription(t, locale, achievement, goal.threshold) : ''}
              </Typography>
              {recent && (
                <Typography variant="caption" component="p" sx={{ color: palette.textTertiary, fontSize: '0.6875rem' }}>
                  {t('achievements.unlockedOn', { date: formatDay(locale, recent) })}
                </Typography>
              )}
            </Box>
            {state.next || achievement.star_step ? (
              <TrackProgress achievement={achievement} />
            ) : (
              <Typography variant="caption" sx={{ color: accent ?? palette.primary, fontWeight: 800 }}>
                ✓ {t('achievements.maxed')}
              </Typography>
            )}
            {achievement.tiers.length > 1 && <TierPips achievement={achievement} />}
          </>
        ) : (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 1 }}>
              <Typography variant="body1" sx={{ fontWeight: 800, color: palette.textSecondary, letterSpacing: 2 }}>
                ???
              </Typography>
              <RarityLabel rarity={achievement.tiers[0].rarity} />
            </Box>
            <Typography
              variant="caption"
              component="p"
              sx={{
                color: state.current ? RARITY_STYLE[state.current.rarity].ink : palette.textTertiary,
                fontWeight: state.current ? 700 : 400,
              }}
            >
              {state.current ? t('achievements.foundByFriend') : t('achievements.secretTitle')}
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.75, color: palette.textSecondary, fontStyle: 'italic' }}>
              {t('achievements.hint', { hint })}
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
});

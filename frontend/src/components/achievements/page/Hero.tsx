'use client';

import { type ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { useLocale, useT } from '@/i18n';
import { useIsMobile } from '@/lib/useIsMobile';
import { palette } from '@/lib/palette';
import { ACHIEVEMENT_RARITIES, type Achievement, type AchievementSummary } from '@/types/profile';
import { AchievementBadge } from '../AchievementBadge';
import { DarkTooltip, ProgressBar, RarityLabel, InfoHint } from '../AchievementParts';
import { formatNumber, RARITY_STYLE, rankName } from '../catalog';
import { CompletionHelp, RankHelp, RarityHelp, SecretsHelp, StarsHelp, XpHelp } from '../HelpTooltips';
import { levelRarity } from '../level';
import { SECRET_CATEGORIES } from './filters';

export function Hero({ summary, achievements }: { summary: AchievementSummary; achievements: Achievement[] }) {
  const t = useT();
  const isMobile = useIsMobile();
  const locale = useLocale();
  const rarity = levelRarity(summary.level);
  const ink = RARITY_STYLE[rarity].ink;
  const span = Math.max(1, summary.level_end - summary.level_start);
  const percent = summary.total ? Math.round((summary.unlocked / summary.total) * 100) : 0;
  const secrets = achievements.filter((a) => SECRET_CATEGORIES.includes(a.category));
  const secretsFound = secrets.filter((a) => a.tiers[0]?.unlocked).length;

  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        p: { xs: 2, md: 3.5 },
        borderRadius: 3,
        border: `1px solid ${palette.border}`,
        backgroundColor: palette.surface,
        backgroundImage: `radial-gradient(ellipse at 0% 0%, ${ink}22, transparent 55%), radial-gradient(ellipse at 100% 100%, rgba(122,92,255,0.10), transparent 50%)`,
        display: 'grid',
        gap: { xs: 2.5, md: 4 },
        gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.4fr) minmax(0, 1fr)' },
        alignItems: 'center',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, md: 3 }, minWidth: 0 }}>
        <AchievementBadge rarity={rarity} size={isMobile ? 80 : 112}>
          <Box sx={{ textAlign: 'center', lineHeight: 1 }}>
            <Typography sx={{ fontSize: '0.6875rem', fontWeight: 800, letterSpacing: 1.5, color: ink, opacity: 0.8 }}>
              {t('achievements.levelShort').toUpperCase()}
            </Typography>
            <Typography sx={{ fontSize: '2.3rem', fontWeight: 900, color: ink, lineHeight: 1 }}>
              {summary.level}
            </Typography>
          </Box>
        </AchievementBadge>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="h4" component="p" sx={{ fontWeight: 900, lineHeight: 1.1, color: ink, fontSize: { xs: '1.4rem', sm: '2.125rem' }, overflowWrap: 'anywhere' }}>
              {rankName(t, summary.level)}
            </Typography>
            <InfoHint content={<RankHelp level={summary.level} />} label={t('achievements.help.rankTitle')} size={18} />
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.5 }}>
            <Typography sx={{ color: palette.textTertiary, fontWeight: 700 }}>
              {t('achievements.level', { level: summary.level })} ·{' '}
              {t('achievements.xp', { points: formatNumber(locale, summary.points) })}
            </Typography>
            <InfoHint content={<XpHelp summary={summary} />} label={t('achievements.help.xpTitle')} />
          </Box>
          <ProgressBar ratio={(summary.points - summary.level_start) / span} rarity={rarity} height={10} />
          <Typography variant="caption" sx={{ display: 'block', mt: 0.75, color: palette.textTertiary }}>
            {t('achievements.toNextLevel', {
              points: formatNumber(locale, summary.level_end - summary.points),
              level: summary.level + 1,
            })}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ display: 'grid', gap: 2 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: { xs: 1, sm: 1.5 } }}>
          <StatTile
            value={t('common.percent', { value: percent })}
            label={t('achievements.unlockedCount', { unlocked: summary.unlocked, total: summary.total })}
            help={<CompletionHelp />}
          />
          <StatTile
            value={`${secretsFound}/${secrets.length}`}
            label={t('achievements.secretsFound', { found: secretsFound, total: secrets.length })}
            help={<SecretsHelp />}
          />
          <StatTile
            value={`★ ${summary.stars}`}
            label={t('achievements.bonusStars')}
            help={<StarsHelp />}
            accent="#ff9cf0"
          />
        </Box>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: { xs: 1.5, sm: 2 },
            justifyContent: { xs: 'flex-start', lg: 'flex-end' },
          }}
        >
          <InfoHint content={<RarityHelp />} label={t('achievements.rarity')} />
          {ACHIEVEMENT_RARITIES.map((r) => (
            <DarkTooltip key={r} title={<RarityLabel rarity={r} />}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <AchievementBadge rarity={r} size={26} animated={false} />
                <Typography sx={{ fontWeight: 900, color: RARITY_STYLE[r].ink }}>
                  {summary.rarity_counts[r] ?? 0}
                </Typography>
              </Box>
            </DarkTooltip>
          ))}
        </Box>
      </Box>
    </Box>
  );
}

export function StatTile({ value, label, help, accent }: { value: string; label: string; help: ReactNode; accent?: string }) {
  return (
    <Box
      sx={{
        position: 'relative',
        p: { xs: 1, sm: 1.5 },
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.03)',
        border: `1px solid ${palette.border}`,
        minWidth: 0,
      }}
    >
      <Typography sx={{ fontWeight: 900, fontSize: { xs: '1.1rem', sm: '1.35rem' }, lineHeight: 1.1, color: accent ?? palette.textOnDark }}>
        {value}
      </Typography>
      <Box sx={{ position: 'absolute', top: 6, right: 6 }}>
        <InfoHint content={help} label={label} size={14} />
      </Box>
      <Typography variant="caption" sx={{ color: palette.textTertiary, lineHeight: 1.25, display: 'block' }}>
        {label}
      </Typography>
    </Box>
  );
}


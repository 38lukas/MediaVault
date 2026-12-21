'use client';

import { createElement, type ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { useLocale, useT } from '@/i18n';
import { richText } from '@/i18n/rich';
import { QuestionMarkRoundedIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { ACHIEVEMENT_RARITIES, XP_SOURCES, type AchievementRarity, type AchievementSummary } from '@/types/profile';
import { AchievementBadge } from './AchievementBadge';
import { formatNumber, kindIcon, RARITY_POINTS, RARITY_STYLE, rankName } from './catalog';

// Compact, structured tooltip bodies for the achievement help icons.

const STAR = '#ff9cf0';
// XP rules; mirror the constants in backend app/services/achievements/xp.py.
const STAR_POINTS = 250;
const FINISHED_XP = 10;
const JOURNAL_DAY_XP = 5;
const LEVEL_BASE = 100;
const LEVEL_STEP = 40;
const RANK_LEVELS = [1, 5, 10, 15, 20, 25, 30, 40]; // Mirrors catalog rankName.
const METAL_LEVELS: [number, AchievementRarity][] = [
  [1, 'Bronze'],
  [10, 'Silver'],
  [20, 'Gold'],
  [30, 'Platinum'],
  [40, 'Mythic'],
];

function Hl({ children, color = palette.primary }: { children: ReactNode; color?: string }) {
  return (
    <Box component="span" sx={{ color, fontWeight: 800 }}>
      {children}
    </Box>
  );
}

function HelpCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box sx={{ width: { xs: 'auto', sm: 250 }, maxWidth: '100%', p: 0.5, display: 'grid', gap: 1 }}>
      <Typography
        sx={{ fontSize: '0.68rem', fontWeight: 800, letterSpacing: 1.2, textTransform: 'uppercase', color: palette.primary }}
      >
        {title}
      </Typography>
      {children}
    </Box>
  );
}

// One line with a small graphic in front.
function Row({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
      <Box sx={{ width: 18, display: 'flex', justifyContent: 'center', flexShrink: 0, pt: '1px' }}>{icon}</Box>
      <Typography sx={{ fontSize: '0.8rem', lineHeight: 1.4, color: 'rgba(255,255,255,0.85)' }}>{children}</Typography>
    </Box>
  );
}

function Dot({ color = palette.primary }: { color?: string }) {
  return <Box sx={{ width: 5, height: 5, mt: '6px', borderRadius: '50%', backgroundColor: color }} />;
}

function Divider() {
  return <Box sx={{ height: '1px', backgroundColor: palette.border }} />;
}

// XP rule line: label on the left, amount on the right.
function XpLine({ icon, label, amount, color }: { icon: ReactNode; label: string; amount: string; color?: string }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      <Box sx={{ width: 14, display: 'flex', justifyContent: 'center', flexShrink: 0 }}>{icon}</Box>
      <Typography sx={{ fontSize: '0.78rem', color: color ?? 'rgba(255,255,255,0.85)', fontWeight: 700, flex: 1 }}>
        {label}
      </Typography>
      <Typography sx={{ fontSize: '0.78rem', fontWeight: 800 }}>{amount}</Typography>
    </Box>
  );
}

function SubTitle({ children }: { children: ReactNode }) {
  return <Typography sx={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.55)' }}>{children}</Typography>;
}

export function XpHelp({ summary }: { summary?: AchievementSummary }) {
  const t = useT();
  const locale = useLocale();
  return (
    <HelpCard title={t('achievements.help.xpTitle')}>
      {summary && (
        <>
          <Typography sx={{ fontSize: '1.1rem', fontWeight: 900, lineHeight: 1 }}>
            {t('achievements.xp', { points: formatNumber(locale, summary.points) })}
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 1.5, rowGap: 0.25 }}>
            {XP_SOURCES.map((source) => (
              <Box key={source} sx={{ display: 'flex', justifyContent: 'space-between', gap: 0.5 }}>
                <Typography sx={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.55)' }}>
                  {t(`achievements.help.xpSource.${source}`)}
                </Typography>
                <Typography sx={{ fontSize: '0.72rem', fontWeight: 800 }}>
                  {formatNumber(locale, summary.xp_sources?.[source] ?? 0)}
                </Typography>
              </Box>
            ))}
          </Box>
          <Divider />
        </>
      )}
      <SubTitle>{t('achievements.help.xpActivity')}</SubTitle>
      <XpLine icon={<Dot />} label={t('achievements.help.xpFinished')} amount={`+${FINISHED_XP}`} />
      <XpLine icon={<Dot />} label={t('achievements.help.xpJournal')} amount={`+${JOURNAL_DAY_XP}`} />
      <SubTitle>{t('achievements.help.xpPerTier')}</SubTitle>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 1.5, rowGap: 0.5 }}>
        {ACHIEVEMENT_RARITIES.map((rarity) => (
          <XpLine
            key={rarity}
            icon={<AchievementBadge rarity={rarity} size={14} animated={false} />}
            label={t(`rarity.${rarity}`)}
            amount={`+${RARITY_POINTS[rarity]}`}
            color={RARITY_STYLE[rarity].ink}
          />
        ))}
        <XpLine
          icon={<Box component="span" sx={{ color: STAR, fontSize: '0.8rem' }}>★</Box>}
          label={t('achievements.help.star')}
          amount={`+${STAR_POINTS}`}
          color={STAR}
        />
      </Box>
      <Divider />
      <Row icon={<Dot />}>
        {richText(t('achievements.help.levelCost'), {
          base: <Hl>{LEVEL_BASE} XP</Hl>,
          amount: <Hl>+{LEVEL_STEP} XP</Hl>,
        })}
      </Row>
    </HelpCard>
  );
}

export function RankHelp({ level }: { level: number }) {
  const t = useT();
  const current = RANK_LEVELS.reduce((best, min, i) => (level >= min ? i : best), 0);
  return (
    <HelpCard title={t('achievements.help.rankTitle')}>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 1.5, rowGap: 0.25 }}>
        {RANK_LEVELS.map((min, i) => (
          <Box key={min} sx={{ display: 'flex', gap: 0.75, alignItems: 'baseline' }}>
            <Typography sx={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.45)', width: 32, flexShrink: 0 }}>
              {t('achievements.levelShort')} {min}
            </Typography>
            <Typography
              sx={{
                fontSize: '0.78rem',
                fontWeight: i === current ? 900 : 600,
                color: i === current ? palette.primary : 'rgba(255,255,255,0.8)',
              }}
            >
              {rankName(t, min)}
            </Typography>
          </Box>
        ))}
      </Box>
      <Divider />
      <Typography sx={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.55)' }}>{t('achievements.help.rankMetal')}</Typography>
      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
        {METAL_LEVELS.map(([min, rarity]) => (
          <Box key={min} sx={{ display: 'grid', justifyItems: 'center', gap: 0.25 }}>
            <AchievementBadge rarity={rarity} size={18} animated={false} />
            <Typography sx={{ fontSize: '0.62rem', color: RARITY_STYLE[rarity].ink, fontWeight: 700 }}>
              {t('achievements.levelShort')} {min}
            </Typography>
          </Box>
        ))}
      </Box>
    </HelpCard>
  );
}

export function StarsHelp() {
  const t = useT();
  return (
    <HelpCard title={t('achievements.bonusStars')}>
      <Row icon={<Box component="span" sx={{ color: STAR, fontWeight: 900 }}>∞</Box>}>
        {richText(t('achievements.help.starsEndless'), { endless: <Hl color={STAR}>∞</Hl> })}
      </Row>
      <Row icon={<Box component="span" sx={{ color: STAR }}>★</Box>}>
        {richText(t('achievements.help.starsStep'), { star: <Hl color={STAR}>★ +{STAR_POINTS} XP</Hl> })}
      </Row>
    </HelpCard>
  );
}

export function EndlessHelp({ step }: { step: string }) {
  const t = useT();
  return (
    <HelpCard title={`∞ ${t('achievements.endless')}`}>
      <Row icon={<Dot color={STAR} />}>{t('achievements.help.endlessAfter')}</Row>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1,
          py: 0.75,
          borderRadius: 1.5,
          backgroundColor: 'rgba(255,156,240,0.08)',
          fontSize: '0.85rem',
          fontWeight: 800,
        }}
      >
        <span>+{step}</span>
        <Box component="span" sx={{ color: 'rgba(255,255,255,0.4)' }}>→</Box>
        <Box component="span" sx={{ color: STAR }}>★ +{STAR_POINTS} XP</Box>
      </Box>
    </HelpCard>
  );
}

export function CompletionHelp() {
  const t = useT();
  const seasons = <Hl>{t('achievementCategory.seasons')}</Hl>;
  return (
    <HelpCard title={t('achievements.help.completionTitle')}>
      <Row icon={<Dot />}>{t('achievements.help.completionCounts')}</Row>
      <Row icon={<Dot color="rgba(255,255,255,0.35)" />}>
        {richText(t('achievements.help.completionSeasons'), { seasons })}
      </Row>
      <Row icon={<Dot color={RARITY_STYLE.Gold.ink} />}>
        {richText(t('achievements.help.stillXp'), { xp: <Hl color={RARITY_STYLE.Gold.ink}>XP</Hl> })}
      </Row>
    </HelpCard>
  );
}

export function SecretsHelp() {
  const t = useT();
  return (
    <HelpCard title={t('achievementCategory.secret')}>
      <Row icon={<QuestionMarkRoundedIcon sx={{ fontSize: 16, color: palette.primary }} />}>
        {richText(t('achievements.help.secretsData'), { name: <Hl>{t('achievementCategory.secret')}</Hl> })}
      </Row>
      <Row icon={createElement(kindIcon('easter_egg'), { sx: { fontSize: 16, color: RARITY_STYLE.Gold.ink } })}>
        {richText(t('achievements.help.secretsEggs'), {
          name: <Hl color={RARITY_STYLE.Gold.ink}>{t('achievementCategory.hidden')}</Hl>,
        })}
      </Row>
    </HelpCard>
  );
}

export function RarityHelp() {
  const t = useT();
  return (
    <HelpCard title={t('achievements.rarity')}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        {ACHIEVEMENT_RARITIES.map((rarity, i) => (
          <Box key={rarity} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <AchievementBadge rarity={rarity} size={16} animated={false} />
            {i < ACHIEVEMENT_RARITIES.length - 1 && (
              <Box component="span" sx={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.7rem' }}>›</Box>
            )}
          </Box>
        ))}
        <Typography sx={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.45)', ml: 0.5 }}>
          {t('achievements.help.rarer')}
        </Typography>
      </Box>
      <Row icon={<Dot />}>
        {richText(t('achievements.help.rarityCounts'), { seasons: <Hl>{t('achievementCategory.seasons')}</Hl> })}
      </Row>
    </HelpCard>
  );
}

export function SeasonsHelp() {
  const t = useT();
  return (
    <HelpCard title={t('achievementCategory.seasons')}>
      <Row icon={<Dot />}>{t('achievements.help.seasonsNew')}</Row>
      <Row icon={<Dot color={RARITY_STYLE.Gold.ink} />}>
        {richText(t('achievements.help.stillXp'), { xp: <Hl color={RARITY_STYLE.Gold.ink}>XP</Hl> })}
      </Row>
      <Row icon={<Dot color="rgba(255,255,255,0.35)" />}>
        {richText(t('achievements.help.seasonsNotCounted'), {
          completion: <Hl>{t('achievements.help.completionTitle')}</Hl>,
        })}
      </Row>
    </HelpCard>
  );
}

export function AlmostHelp() {
  const t = useT();
  return (
    <HelpCard title={t('achievements.almostThere')}>
      <Row icon={<Dot />}>{t('achievements.help.almost')}</Row>
    </HelpCard>
  );
}

'use client';

import { useMemo, useState, type ReactNode } from 'react';
import {
  Box,
  Dialog,
  IconButton,
  Tab,
  Tabs,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { useLocale, useT } from '@/i18n';
import { palette } from '@/lib/palette';
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_RARITIES,
  type Achievement,
  type AchievementCategory,
  type AchievementSummary,
} from '@/types/profile';
import { AchievementBadge } from './AchievementBadge';
import {
  DarkTooltip,
  formatDay,
  ProgressBar,
  RarityLabel,
  TierPips,
  TrackBadge,
  TrackProgress,
  TrackTooltipBody,
  trackTitle,
} from './AchievementParts';
import {
  formatNumber,
  kindIcon,
  latestUnlock,
  RARITY_STYLE,
  rankName,
  tierDescription,
  trackState,
} from './catalog';
import { levelRarity } from './level';

type Filter = 'all' | 'unlocked' | 'progress' | 'locked';

interface AchievementsDialogProps {
  open: boolean;
  onClose: () => void;
  achievements: Achievement[];
  summary: AchievementSummary;
}

function matchesFilter(achievement: Achievement, filter: Filter): boolean {
  const state = trackState(achievement);
  if (filter === 'unlocked') return state.currentIndex >= 0;
  if (filter === 'progress') return state.next !== null && achievement.value > 0;
  if (filter === 'locked') return state.currentIndex < 0 && achievement.value === 0;
  return true;
}

function tierCounts(list: Achievement[]): { unlocked: number; total: number } {
  const tiers = list.flatMap((a) => a.tiers);
  return { unlocked: tiers.filter((tier) => tier.unlocked).length, total: tiers.length };
}

// Full achievement overview: level header, highlights, then every track by category.
export function AchievementsDialog({ open, onClose, achievements, summary }: AchievementsDialogProps) {
  const t = useT();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const [category, setCategory] = useState<AchievementCategory | 'all'>('all');
  const [filter, setFilter] = useState<Filter>('all');

  const byCategory = useMemo(() => {
    const groups = new Map<AchievementCategory, Achievement[]>();
    for (const achievement of achievements) {
      groups.set(achievement.category, [...(groups.get(achievement.category) ?? []), achievement]);
    }
    return groups;
  }, [achievements]);

  const categories = ACHIEVEMENT_CATEGORIES.filter((c) => byCategory.has(c));
  const shown = category === 'all' ? categories : [category];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="lg"
      fullScreen={fullScreen}
      aria-labelledby="achievements-dialog-title"
      slotProps={{
        paper: {
          sx: {
            backgroundColor: '#0f0f12',
            backgroundImage:
              'radial-gradient(ellipse at 15% 0%, rgba(255,187,61,0.12), transparent 50%), radial-gradient(ellipse at 90% 10%, rgba(122,92,255,0.12), transparent 45%)',
            border: `1px solid ${palette.border}`,
            borderRadius: fullScreen ? 0 : 3,
          },
        },
      }}
    >
      <IconButton
        aria-label={t('achievements.close')}
        onClick={onClose}
        sx={{ position: 'absolute', top: 12, right: 12, color: 'rgba(255,255,255,0.7)', zIndex: 2 }}
      >
        <CloseRoundedIcon />
      </IconButton>

      <Box sx={{ px: { xs: 2, md: 4 }, pt: { xs: 2.5, md: 3.5 }, pb: 2 }}>
        <LevelHeader summary={summary} />
        <Highlights achievements={achievements} />
      </Box>

      <Box
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 1,
          px: { xs: 1, md: 3 },
          backgroundColor: 'rgba(15,15,18,0.92)',
          backdropFilter: 'blur(8px)',
          borderTop: `1px solid ${palette.border}`,
          borderBottom: `1px solid ${palette.border}`,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        <Tabs
          value={category}
          onChange={(_, value) => setCategory(value)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ minHeight: 44, '& .MuiTab-root': { minHeight: 44, textTransform: 'none', fontWeight: 700 } }}
        >
          <Tab value="all" label={t('achievements.filterAll')} />
          {categories.map((c) => {
            const counts = tierCounts(byCategory.get(c) ?? []);
            return (
              <Tab
                key={c}
                value={c}
                label={
                  <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'baseline' }}>
                    {t(`achievementCategory.${c}`)}
                    <Box component="span" sx={{ fontSize: '0.7rem', opacity: 0.55 }}>
                      {counts.unlocked}/{counts.total}
                    </Box>
                  </Box>
                }
              />
            );
          })}
        </Tabs>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={filter}
          onChange={(_, value: Filter | null) => value && setFilter(value)}
          sx={{ my: 0.75, '& .MuiToggleButton-root': { textTransform: 'none', px: 1.25, py: 0.25 } }}
        >
          <ToggleButton value="all">{t('achievements.filterAll')}</ToggleButton>
          <ToggleButton value="unlocked">{t('achievements.filterUnlocked')}</ToggleButton>
          <ToggleButton value="progress">{t('achievements.filterProgress')}</ToggleButton>
          <ToggleButton value="locked">{t('achievements.filterLocked')}</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      <Box sx={{ px: { xs: 2, md: 4 }, py: 3, display: 'grid', gap: 4, overflowY: 'auto' }}>
        {shown.map((c) => {
          const list = (byCategory.get(c) ?? []).filter((a) => matchesFilter(a, filter));
          if (category === 'all' && list.length === 0) return null;
          return (
            <CategorySection
              key={c}
              category={c}
              list={list}
              counts={tierCounts(byCategory.get(c) ?? [])}
              showHeader={category === 'all'}
            />
          );
        })}
      </Box>
    </Dialog>
  );
}

function LevelHeader({ summary }: { summary: AchievementSummary }) {
  const t = useT();
  const locale = useLocale();
  const span = Math.max(1, summary.level_end - summary.level_start);
  const ratio = (summary.points - summary.level_start) / span;
  const percent = summary.total ? Math.round((summary.unlocked / summary.total) * 100) : 0;
  const rarity = levelRarity(summary.level);

  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: { xs: 2, md: 3 },
        pr: 5,
      }}
    >
      <AchievementBadge rarity={rarity} size={88}>
        <Box sx={{ textAlign: 'center', lineHeight: 1 }}>
          <Typography sx={{ fontSize: '0.62rem', fontWeight: 800, letterSpacing: 1, color: RARITY_STYLE[rarity].ink, opacity: 0.8 }}>
            {t('achievements.levelShort').toUpperCase()}
          </Typography>
          <Typography sx={{ fontSize: '1.75rem', fontWeight: 900, color: RARITY_STYLE[rarity].ink, lineHeight: 1 }}>
            {summary.level}
          </Typography>
        </Box>
      </AchievementBadge>

      <Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
        <Typography
          id="achievements-dialog-title"
          variant="overline"
          sx={{ color: 'rgba(255,255,255,0.55)', letterSpacing: 1.5, lineHeight: 1.6 }}
        >
          {t('achievements.title')}
        </Typography>
        <Typography variant="h5" sx={{ fontWeight: 900, lineHeight: 1.15, mb: 1 }}>
          {rankName(t, summary.level)}{' '}
          <Box component="span" sx={{ color: 'rgba(255,255,255,0.45)', fontWeight: 700, fontSize: '1rem' }}>
            · {t('achievements.level', { level: summary.level })}
          </Box>
        </Typography>
        <ProgressBar ratio={ratio} rarity={rarity} height={8} />
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5, gap: 2 }}>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontWeight: 700 }}>
            {t('achievements.xp', { points: formatNumber(locale, summary.points) })}
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
            {t('achievements.toNextLevel', {
              points: formatNumber(locale, summary.level_end - summary.points),
              level: summary.level + 1,
            })}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ display: 'grid', gap: 1, justifyItems: { xs: 'start', md: 'end' } }}>
        <Typography variant="body2" sx={{ fontWeight: 800 }}>
          {t('achievements.unlockedCount', { unlocked: summary.unlocked, total: summary.total })}
          <Box component="span" sx={{ color: 'rgba(255,255,255,0.45)', fontWeight: 600, ml: 1 }}>
            {t('achievements.complete', { percent })}
          </Box>
        </Typography>
        <Box sx={{ display: 'flex', gap: 1.25, alignItems: 'center' }}>
          {ACHIEVEMENT_RARITIES.map((r) => (
            <DarkTooltip key={r} title={<RarityLabel rarity={r} />}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <AchievementBadge rarity={r} size={22} animated={false} />
                <Typography variant="caption" sx={{ fontWeight: 800, color: RARITY_STYLE[r].ink }}>
                  {summary.rarity_counts[r] ?? 0}
                </Typography>
              </Box>
            </DarkTooltip>
          ))}
          {summary.stars > 0 && (
            <DarkTooltip title={t('achievements.bonusStars')}>
              <Typography variant="caption" sx={{ fontWeight: 800, color: '#ff9cf0' }}>
                ★ {summary.stars}
              </Typography>
            </DarkTooltip>
          )}
        </Box>
      </Box>
    </Box>
  );
}

// "Almost there" (closest next tiers) and "Recently unlocked".
function Highlights({ achievements }: { achievements: Achievement[] }) {
  const t = useT();
  const locale = useLocale();
  const almost = achievements
    .map((a) => ({ a, state: trackState(a) }))
    .filter(({ a, state }) => state.revealed && state.next && a.value > 0 && state.ratio < 1)
    .sort((x, y) => y.state.ratio - x.state.ratio)
    .slice(0, 4);

  const recent = achievements
    .flatMap((a) =>
      a.tiers.map((tier, index) => ({ a, tier, index })).filter(({ tier }) => tier.unlocked && tier.unlocked_at),
    )
    .sort((x, y) => (y.tier.unlocked_at ?? '').localeCompare(x.tier.unlocked_at ?? ''))
    .slice(0, 6);

  if (almost.length === 0 && recent.length === 0) return null;

  return (
    <Box
      sx={{
        mt: 3,
        display: 'grid',
        gap: 2,
        gridTemplateColumns: { xs: '1fr', md: recent.length ? '3fr 2fr' : '1fr' },
      }}
    >
      {almost.length > 0 && (
        <Box>
          <SectionLabel>{t('achievements.almostThere')}</SectionLabel>
          <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            {almost.map(({ a, state }) => (
              <Box
                key={a.id}
                sx={{
                  display: 'flex',
                  gap: 1.5,
                  alignItems: 'center',
                  p: 1.25,
                  borderRadius: 2,
                  backgroundColor: 'rgba(255,255,255,0.03)',
                  border: `1px solid ${palette.border}`,
                }}
              >
                <AchievementBadge
                  rarity={null}
                  icon={kindIcon(a.kind)}
                  size={44}
                  progress={state.ratio}
                  progressRarity={state.next?.rarity}
                />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" noWrap sx={{ fontWeight: 800 }}>
                    {trackTitle(t, a, state.nextIndex)}
                  </Typography>
                  <Typography variant="caption" noWrap component="p" sx={{ color: 'rgba(255,255,255,0.55)', mb: 0.5 }}>
                    {tierDescription(t, locale, a, state.next?.threshold ?? 0)}
                  </Typography>
                  <ProgressBar ratio={state.ratio} rarity={state.next?.rarity ?? null} height={4} />
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      )}
      {recent.length > 0 && (
        <Box>
          <SectionLabel>{t('achievements.recent')}</SectionLabel>
          <Box sx={{ display: 'grid', gap: 0.75 }}>
            {recent.map(({ a, tier, index }) => (
              <Box key={`${a.id}-${tier.threshold}`} sx={{ display: 'flex', gap: 1.25, alignItems: 'center' }}>
                <AchievementBadge rarity={tier.rarity} icon={kindIcon(a.kind)} size={30} animated={false} />
                <Typography variant="body2" noWrap sx={{ fontWeight: 700, flex: 1, minWidth: 0 }}>
                  {trackTitle(t, a, index)}
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', whiteSpace: 'nowrap' }}>
                  {formatDay(locale, tier.unlocked_at ?? '')}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <Typography
      variant="overline"
      component="h3"
      sx={{ display: 'block', color: 'rgba(255,255,255,0.55)', letterSpacing: 1.4, lineHeight: 1.4, mb: 1 }}
    >
      {children}
    </Typography>
  );
}

function CategorySection({
  category,
  list,
  counts,
  showHeader,
}: {
  category: AchievementCategory;
  list: Achievement[];
  counts: { unlocked: number; total: number };
  showHeader: boolean;
}) {
  const t = useT();
  if (list.length === 0) {
    return (
      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)' }}>
        {t('achievements.empty')}
      </Typography>
    );
  }

  const header = showHeader && (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
      <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 900 }}>
        {t(`achievementCategory.${category}`)}
      </Typography>
      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', fontWeight: 700 }}>
        {counts.unlocked}/{counts.total}
      </Typography>
      <Box sx={{ flex: 1, height: '1px', backgroundColor: palette.border }} />
    </Box>
  );

  if (category === 'seasons') {
    const years = [...new Set(list.map((a) => a.year ?? 0))].sort((a, b) => b - a);
    const currentYear = new Date().getFullYear();
    return (
      <Box>
        {header}
        <Box sx={{ display: 'grid', gap: 2.5 }}>
          {years.map((year) => (
            <Box key={year}>
              <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1 }}>
                <Typography sx={{ fontWeight: 900, fontSize: '1.1rem' }}>{year}</Typography>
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
    <Box>
      {header}
      <CardGrid list={list} />
    </Box>
  );
}

function CardGrid({ list }: { list: Achievement[] }) {
  return (
    <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))' }}>
      {list.map((achievement) => (
        <AchievementCard key={achievement.id} achievement={achievement} />
      ))}
    </Box>
  );
}

function AchievementCard({ achievement }: { achievement: Achievement }) {
  const t = useT();
  const locale = useLocale();
  const state = trackState(achievement);
  const rarity = state.current?.rarity ?? null;
  const accent = rarity ? RARITY_STYLE[rarity].ink : null;
  const shownIndex = state.currentIndex >= 0 ? state.currentIndex : state.nextIndex;
  const goal = state.next ?? state.current;
  const recent = latestUnlock(achievement);

  return (
    <Box
      sx={{
        position: 'relative',
        display: 'flex',
        gap: 1.75,
        p: 1.75,
        borderRadius: 2.5,
        border: `1px solid ${accent ? `${accent}40` : palette.border}`,
        background: accent
          ? `linear-gradient(135deg, ${accent}14, rgba(255,255,255,0.02) 60%)`
          : 'rgba(255,255,255,0.02)',
        transition: 'transform 0.15s ease, border-color 0.15s ease',
        '&:hover': { transform: 'translateY(-2px)', borderColor: accent ? `${accent}80` : palette.borderStrong },
        ...(rarity === 'Mythic' && {
          borderColor: 'transparent',
          background:
            'linear-gradient(#141018, #141018) padding-box, linear-gradient(120deg, #ff4fd8, #7a5cff, #3de0ff, #ffe14a) border-box',
        }),
      }}
    >
      <DarkTooltip title={<TrackTooltipBody achievement={achievement} />}>
        <Box sx={{ pt: 0.25 }}>
          <TrackBadge achievement={achievement} size={64} />
        </Box>
      </DarkTooltip>

      <Box sx={{ flex: 1, minWidth: 0, display: 'grid', gap: 0.75, alignContent: 'start' }}>
        {state.revealed ? (
          <>
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 1 }}>
                <Typography
                  variant="body1"
                  sx={{
                    fontWeight: 800,
                    lineHeight: 1.2,
                    color: rarity ? palette.textOnDark : 'rgba(255,255,255,0.75)',
                  }}
                >
                  {trackTitle(t, achievement, shownIndex)}
                </Typography>
                {rarity && <RarityLabel rarity={rarity} />}
              </Box>
              <Typography variant="caption" component="p" sx={{ color: 'rgba(255,255,255,0.6)', lineHeight: 1.35 }}>
                {goal ? tierDescription(t, locale, achievement, goal.threshold) : ''}
              </Typography>
              {recent && (
                <Typography variant="caption" component="p" sx={{ color: 'rgba(255,255,255,0.38)', fontSize: '0.68rem' }}>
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
            <Typography variant="body1" sx={{ fontWeight: 800, color: 'rgba(255,255,255,0.7)', letterSpacing: 2 }}>
              ???
            </Typography>
            <Typography variant="caption" component="p" sx={{ color: 'rgba(255,255,255,0.5)' }}>
              {t('achievements.secretTitle')} · {t('achievements.secretHint')}
            </Typography>
            <Box sx={{ mt: 0.75 }}>
              <RarityLabel rarity={achievement.tiers[0].rarity} />
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
}

'use client';

import { createElement, useEffect, useMemo, useRef, useState, type ElementType, type ReactNode } from 'react';
import { keyframes } from '@emotion/react';
import {
  Alert,
  Box,
  ButtonBase,
  Chip,
  CircularProgress,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
} from '@mui/material';
import { PillSelect } from '@/components/common/PillSelect';
import { SectionDivider } from '@/components/common/SectionDivider';
import { isTranslationKey, useLocale, useT, type TFunction } from '@/i18n';
import { CloseIcon, QuestionMarkRoundedIcon, SearchIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { CONTROL_HEIGHT, OUTLINED_SELECTED, TAB_IDLE } from '@/lib/theme';
import { useGetProfileStatsQuery } from '@/redux/api';
import { useAppSelector } from '@/redux/hooks';
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_RARITIES,
  type Achievement,
  type AchievementCategory,
  type AchievementSummary,
} from '@/types/profile';
import { getApiErrorMessage } from '@/utils/apiError';
import { AchievementBadge } from './AchievementBadge';
import {
  DarkTooltip,
  formatDay,
  ProgressBar,
  RarityLabel,
  InfoHint,
  TierPips,
  TrackBadge,
  TrackProgress,
  TrackTooltipBody,
  trackTitle,
} from './AchievementParts';
import {
  formatAmount,
  formatNumber,
  kindIcon,
  latestUnlock,
  RARITY_STYLE,
  rankName,
  showcaseScore,
  tierDescription,
  tierName,
  trackState,
} from './catalog';
import {
  AlmostHelp,
  CompletionHelp,
  EndlessHelp,
  RankHelp,
  RarityHelp,
  SeasonsHelp,
  SecretsHelp,
  StarsHelp,
  XpHelp,
} from './HelpTooltips';
import { levelRarity } from './level';
import { useUnlockSecret } from './SecretAchievements';

type Filter = 'all' | 'unlocked' | 'progress' | 'locked';
type Sort = 'category' | 'closest' | 'rarest' | 'recent';
type CategoryId = AchievementCategory | 'all';

const SECRET_CATEGORIES: AchievementCategory[] = ['secret', 'hidden'];

// Emblem shown next to each category in the navigation.
const CATEGORY_ICON_KIND: Partial<Record<AchievementCategory, string>> = {
  collection: 'library_size',
  completion: 'finished_total',
  time: 'hours_total',
  dedication: 'streak',
  critic: 'ratings',
  explorer: 'genres',
  hidden: 'easter_egg',
  seasons: 'year_finished',
};

function categoryIcon(category: CategoryId): ElementType {
  if (category === 'secret') return QuestionMarkRoundedIcon;
  if (category === 'all') return kindIcon('_overview');
  return kindIcon(CATEGORY_ICON_KIND[category] ?? '');
}

const shake = keyframes({
  '0%, 100%': { transform: 'translateX(0)' },
  '20%, 60%': { transform: 'translateX(-4px) rotate(-2deg)' },
  '40%, 80%': { transform: 'translateX(4px) rotate(2deg)' },
});

const crack = keyframes({
  '0%': { transform: 'scale(1) rotate(0deg)' },
  '30%': { transform: 'scale(1.4) rotate(-15deg)' },
  '60%': { transform: 'scale(1.3) rotate(12deg)' },
  '100%': { transform: 'scale(1) rotate(0deg)' },
});

function tierCounts(list: Achievement[]): { unlocked: number; total: number } {
  const tiers = list.flatMap((a) => a.tiers);
  return { unlocked: tiers.filter((tier) => tier.unlocked).length, total: tiers.length };
}

function matchesFilter(achievement: Achievement, filter: Filter): boolean {
  const state = trackState(achievement);
  if (filter === 'unlocked') return state.currentIndex >= 0;
  if (filter === 'progress') return state.next !== null && achievement.value > 0;
  if (filter === 'locked') return state.currentIndex < 0 && achievement.value === 0;
  return true;
}

// Every searchable text of a track: tier names and goals (secrets only once revealed).
function searchText(t: TFunction, locale: string, achievement: Achievement): string {
  if (!trackState(achievement).revealed) return '';
  return achievement.tiers
    .flatMap((tier, i) => [tierName(t, achievement.kind, i), tierDescription(t, locale, achievement, tier.threshold)])
    .concat(achievement.year ? [String(achievement.year)] : [])
    .join(' ')
    .toLowerCase();
}

function sortTracks(list: Achievement[], sort: Sort): Achievement[] {
  if (sort === 'closest') {
    const key = (a: Achievement) => {
      const state = trackState(a);
      return state.next && state.revealed ? state.ratio : -1;
    };
    return [...list].sort((a, b) => key(b) - key(a));
  }
  if (sort === 'rarest') return [...list].sort((a, b) => showcaseScore(b) - showcaseScore(a));
  if (sort === 'recent') {
    return [...list].sort((a, b) => (latestUnlock(b) ?? '').localeCompare(latestUnlock(a) ?? ''));
  }
  return list;
}

const AFK_MS = 5 * 60 * 1000;

// Easter eggs of this page: being here at 13:37, and leaving it untouched for five minutes.
function useTimeEasterEggs() {
  const unlockSecret = useUnlockSecret();
  useEffect(() => {
    const checkLeet = () => {
      const now = new Date();
      if (now.getHours() === 13 && now.getMinutes() === 37) unlockSecret('leet');
    };
    checkLeet();
    const clock = window.setInterval(checkLeet, 15000);

    let idle = 0;
    const restart = () => {
      window.clearTimeout(idle);
      idle = window.setTimeout(() => {
        if (document.visibilityState === 'visible') unlockSecret('afk');
        else restart();
      }, AFK_MS);
    };
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart'];
    events.forEach((name) => window.addEventListener(name, restart, { passive: true }));
    restart();
    return () => {
      window.clearInterval(clock);
      window.clearTimeout(idle);
      events.forEach((name) => window.removeEventListener(name, restart));
    };
  }, [unlockSecret]);
}

// Achievements page: level hero, highlights, category navigation and every track as a card.
export function AchievementsPage() {
  const t = useT();
  const locale = useLocale();
  const username = useAppSelector((state) => state.auth.username);
  const { data, isLoading, isError, error } = useGetProfileStatsQuery(undefined, { skip: !username });
  const [category, setCategory] = useState<CategoryId>('all');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('category');
  const [query, setQuery] = useState('');

  const achievements = useMemo(() => data?.achievements ?? [], [data]);
  const byCategory = useMemo(() => {
    const groups = new Map<AchievementCategory, Achievement[]>();
    for (const achievement of achievements) {
      groups.set(achievement.category, [...(groups.get(achievement.category) ?? []), achievement]);
    }
    return groups;
  }, [achievements]);
  const categories = ACHIEVEMENT_CATEGORIES.filter((c) => byCategory.has(c));

  const needle = query.trim().toLowerCase();
  const visible = (list: Achievement[]) =>
    sortTracks(
      list.filter(
        (a) => matchesFilter(a, filter) && (!needle || searchText(t, locale, a).includes(needle)),
      ),
      sort,
    );
  const shown = category === 'all' ? categories : [category];
  const sections = shown
    .map((c) => ({ category: c, list: visible(byCategory.get(c) ?? []) }))
    .filter((section) => section.list.length > 0);
  const easterEgg = achievements.find((a) => a.id === 'easter_egg');
  useTimeEasterEggs();

  return (
    <>
      <SectionDivider label={t('achievements.title')} />

      {isLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      )}
      {isError && <Alert severity="error">{getApiErrorMessage(error, t('achievements.loadFailed'), t)}</Alert>}

      {data?.achievement_summary && (
        <Box sx={{ display: 'grid', gap: 3 }}>
          <Hero summary={data.achievement_summary} achievements={achievements} />
          <Highlights achievements={achievements} />

          <Box
            sx={{
              display: 'grid',
              gap: 3,
              gridTemplateColumns: { xs: '1fr', md: '250px minmax(0, 1fr)' },
              alignItems: 'start',
            }}
          >
            <CategoryNav
              categories={categories}
              byCategory={byCategory}
              selected={category}
              onSelect={setCategory}
              all={achievements}
            />

            <Box sx={{ display: 'grid', gap: 3, minWidth: 0 }}>
              <Toolbar
                query={query}
                onQuery={setQuery}
                filter={filter}
                onFilter={setFilter}
                sort={sort}
                onSort={setSort}
              />
              {sections.length === 0 && (
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)', py: 4, textAlign: 'center' }}>
                  {needle ? t('achievements.noMatches') : t('achievements.empty')}
                </Typography>
              )}
              {sections.map(({ category: c, list }) => (
                <CategorySection
                  key={c}
                  category={c}
                  list={list}
                  counts={tierCounts(byCategory.get(c) ?? [])}
                  grouped={sort === 'category'}
                />
              ))}
            </Box>
          </Box>

          <HiddenEgg found={Boolean(easterEgg?.tiers[0]?.unlocked)} />
        </Box>
      )}
    </>
  );
}

// --- hero --------------------------------------------------------------------------------

function Hero({ summary, achievements }: { summary: AchievementSummary; achievements: Achievement[] }) {
  const t = useT();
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
        p: { xs: 2.5, md: 3.5 },
        borderRadius: 3,
        border: `1px solid ${palette.border}`,
        backgroundColor: palette.surface,
        backgroundImage: `radial-gradient(ellipse at 0% 0%, ${ink}22, transparent 55%), radial-gradient(ellipse at 100% 100%, rgba(122,92,255,0.10), transparent 50%)`,
        display: 'grid',
        gap: { xs: 3, md: 4 },
        gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.4fr) minmax(0, 1fr)' },
        alignItems: 'center',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 2, md: 3 }, minWidth: 0 }}>
        <AchievementBadge rarity={rarity} size={112}>
          <Box sx={{ textAlign: 'center', lineHeight: 1 }}>
            <Typography sx={{ fontSize: '0.7rem', fontWeight: 800, letterSpacing: 1.5, color: ink, opacity: 0.8 }}>
              {t('achievements.levelShort').toUpperCase()}
            </Typography>
            <Typography sx={{ fontSize: '2.3rem', fontWeight: 900, color: ink, lineHeight: 1 }}>
              {summary.level}
            </Typography>
          </Box>
        </AchievementBadge>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="h4" component="p" sx={{ fontWeight: 900, lineHeight: 1.1, color: ink }}>
              {rankName(t, summary.level)}
            </Typography>
            <InfoHint content={<RankHelp level={summary.level} />} label={t('achievements.help.rankTitle')} size={18} />
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.5 }}>
            <Typography sx={{ color: 'rgba(255,255,255,0.6)', fontWeight: 700 }}>
              {t('achievements.level', { level: summary.level })} ·{' '}
              {t('achievements.xp', { points: formatNumber(locale, summary.points) })}
            </Typography>
            <InfoHint content={<XpHelp summary={summary} />} label={t('achievements.help.xpTitle')} />
          </Box>
          <ProgressBar ratio={(summary.points - summary.level_start) / span} rarity={rarity} height={10} />
          <Typography variant="caption" sx={{ display: 'block', mt: 0.75, color: 'rgba(255,255,255,0.5)' }}>
            {t('achievements.toNextLevel', {
              points: formatNumber(locale, summary.level_end - summary.points),
              level: summary.level + 1,
            })}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ display: 'grid', gap: 2 }}>
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
          <StatTile
            value={`${percent}%`}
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
            gap: 2,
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

function StatTile({ value, label, help, accent }: { value: string; label: string; help: ReactNode; accent?: string }) {
  return (
    <Box
      sx={{
        position: 'relative',
        p: 1.5,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.03)',
        border: `1px solid ${palette.border}`,
        minWidth: 0,
      }}
    >
      <Typography sx={{ fontWeight: 900, fontSize: '1.35rem', lineHeight: 1.1, color: accent ?? palette.textOnDark }}>
        {value}
      </Typography>
      <Box sx={{ position: 'absolute', top: 6, right: 6 }}>
        <InfoHint content={help} label={label} size={14} />
      </Box>
      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.55)', lineHeight: 1.25, display: 'block' }}>
        {label}
      </Typography>
    </Box>
  );
}

// --- highlights --------------------------------------------------------------------------

function Highlights({ achievements }: { achievements: Achievement[] }) {
  const t = useT();
  const locale = useLocale();
  const almost = achievements
    .map((a) => ({ a, state: trackState(a) }))
    .filter(({ a, state }) => state.revealed && state.next && a.value > 0 && state.ratio < 1)
    .sort((x, y) => y.state.ratio - x.state.ratio)
    .slice(0, 4);
  const recent = achievements
    .flatMap((a) => a.tiers.map((tier, index) => ({ a, tier, index })))
    .filter(({ a, tier }) => tier.unlocked && tier.unlocked_at && trackState(a).revealed)
    .sort((x, y) => (y.tier.unlocked_at ?? '').localeCompare(x.tier.unlocked_at ?? ''))
    .slice(0, 5);

  if (almost.length === 0 && recent.length === 0) return null;

  return (
    <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: recent.length ? '3fr 2fr' : '1fr' } }}>
      {almost.length > 0 && (
        <Panel title={t('achievements.almostThere')} help={<AlmostHelp />}>
          <Box sx={{ display: 'grid', gap: 1.25, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            {almost.map(({ a, state }) => (
              <Box key={a.id} sx={{ display: 'flex', gap: 1.5, alignItems: 'center', minWidth: 0 }}>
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
                    <Typography variant="caption" sx={{ fontWeight: 800, color: 'rgba(255,255,255,0.6)' }}>
                      {Math.floor(state.ratio * 100)}%
                    </Typography>
                  </Box>
                  <Typography variant="caption" noWrap component="p" sx={{ color: 'rgba(255,255,255,0.5)', mb: 0.5 }}>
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
              <Box key={`${a.id}-${tier.threshold}`} sx={{ display: 'flex', gap: 1.25, alignItems: 'center' }}>
                <AchievementBadge rarity={tier.rarity} icon={kindIcon(a.kind)} size={32} animated={false} />
                <Typography variant="body2" noWrap sx={{ fontWeight: 700, flex: 1, minWidth: 0 }}>
                  {trackTitle(t, a, index)}
                </Typography>
                <RarityLabel rarity={tier.rarity} />
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', whiteSpace: 'nowrap', minWidth: 84, textAlign: 'right' }}>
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

function Panel({ title, help, children }: { title: string; help?: ReactNode; children: ReactNode }) {
  return (
    <Box
      sx={{
        p: 2,
        borderRadius: 2,
        border: `1px solid ${palette.border}`,
        backgroundColor: palette.surface,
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
          color: 'rgba(255,255,255,0.55)',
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

// --- navigation and toolbar --------------------------------------------------------------

function CategoryNav({
  categories,
  byCategory,
  selected,
  onSelect,
  all,
}: {
  categories: AchievementCategory[];
  byCategory: Map<AchievementCategory, Achievement[]>;
  selected: CategoryId;
  onSelect: (category: CategoryId) => void;
  all: Achievement[];
}) {
  const t = useT();
  const items: { id: CategoryId; label: string; counts: { unlocked: number; total: number } }[] = [
    // Seasons stay out of the overall count, like in the completion percentage.
    {
      id: 'all',
      label: t('achievements.overview'),
      counts: tierCounts(all.filter((a) => a.category !== 'seasons')),
    },
    ...categories.map((c) => ({
      id: c as CategoryId,
      label: t(`achievementCategory.${c}`),
      counts: tierCounts(byCategory.get(c) ?? []),
    })),
  ];

  return (
    <Box component="nav" aria-label={t('achievements.categories')} sx={{ position: { md: 'sticky' }, top: { md: 16 } }}>
      {/* Narrow screens: scrolling chips */}
      <Box sx={{ display: { xs: 'flex', md: 'none' }, gap: 1, overflowX: 'auto', pb: 0.5 }}>
        {items.map(({ id, label, counts }) => {
          const Icon = categoryIcon(id);
          const active = selected === id;
          return (
            <Chip
              key={id}
              icon={<Icon sx={{ fontSize: 18 }} />}
              label={`${label} ${counts.unlocked}/${counts.total}`}
              clickable
              variant="outlined"
              aria-pressed={active}
              onClick={() => onSelect(id)}
              sx={{ height: CONTROL_HEIGHT, flexShrink: 0, ...(active ? OUTLINED_SELECTED : TAB_IDLE), '& .MuiChip-icon': { color: 'inherit' } }}
            />
          );
        })}
      </Box>

      {/* Wide screens: sidebar */}
      <Box
        sx={{
          display: { xs: 'none', md: 'grid' },
          gap: 0.5,
          p: 1,
          borderRadius: 2,
          border: `1px solid ${palette.border}`,
          backgroundColor: palette.surface,
        }}
      >
        <Typography
          variant="overline"
          sx={{ px: 1.25, pt: 0.5, color: 'rgba(255,255,255,0.45)', letterSpacing: 1.4, lineHeight: 1.8 }}
        >
          {t('achievements.categories')}
        </Typography>
        {items.map(({ id, label, counts }) => {
          const Icon = categoryIcon(id);
          const active = selected === id;
          const ratio = counts.total ? counts.unlocked / counts.total : 0;
          return (
            <ButtonBase
              key={id}
              onClick={() => onSelect(id)}
              aria-current={active ? 'page' : undefined}
              sx={{
                display: 'grid',
                gridTemplateColumns: '22px 1fr auto',
                alignItems: 'center',
                columnGap: 1.25,
                rowGap: 0.6,
                px: 1.25,
                py: 1,
                borderRadius: 1.5,
                textAlign: 'left',
                color: active ? palette.primary : 'rgba(255,255,255,0.8)',
                backgroundColor: active ? `color-mix(in srgb, ${palette.primary} 12%, transparent)` : 'transparent',
                boxShadow: active ? `inset 3px 0 0 ${palette.primary}` : 'none',
                transition: 'background-color 150ms, color 150ms',
                '&:hover': { backgroundColor: active ? undefined : 'rgba(255,255,255,0.05)' },
              }}
            >
              <Icon sx={{ fontSize: 20 }} />
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'inherit' }}>
                {label}
              </Typography>
              <Typography variant="caption" sx={{ fontWeight: 700, color: 'rgba(255,255,255,0.45)' }}>
                {counts.unlocked}/{counts.total}
              </Typography>
              <Box sx={{ gridColumn: '2 / 4' }}>
                <ProgressBar ratio={ratio} rarity={null} height={3} />
              </Box>
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
}

function Toolbar({
  query,
  onQuery,
  filter,
  onFilter,
  sort,
  onSort,
}: {
  query: string;
  onQuery: (value: string) => void;
  filter: Filter;
  onFilter: (value: Filter) => void;
  sort: Sort;
  onSort: (value: Sort) => void;
}) {
  const t = useT();
  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: t('achievements.filterAll') },
    { id: 'unlocked', label: t('achievements.filterUnlocked') },
    { id: 'progress', label: t('achievements.filterProgress') },
    { id: 'locked', label: t('achievements.filterLocked') },
  ];
  return (
    <Box
      sx={{
        p: 2,
        borderRadius: 2,
        border: `1px solid ${palette.border}`,
        backgroundColor: palette.surface,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.5,
      }}
    >
      <TextField
        size="small"
        placeholder={t('achievements.search')}
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        sx={{ flex: '1 1 240px', minWidth: 200 }}
        slotProps={{
          htmlInput: { 'aria-label': t('achievements.search') },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
            endAdornment: query ? (
              <InputAdornment position="end">
                <IconButton size="small" edge="end" aria-label={t('library.clearSearch')} onClick={() => onQuery('')}>
                  <CloseIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ) : undefined,
          },
        }}
      />
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }} role="group" aria-label={t('achievements.show')}>
        {filters.map(({ id, label }) => (
          <Chip
            key={id}
            label={label}
            clickable
            variant="outlined"
            aria-pressed={filter === id}
            onClick={() => onFilter(id)}
            sx={{ height: CONTROL_HEIGHT, ...(filter === id ? OUTLINED_SELECTED : TAB_IDLE) }}
          />
        ))}
      </Box>
      <PillSelect<Sort>
        value={sort}
        onChange={onSort}
        ariaLabel={t('achievements.sortBy')}
        options={[
          { value: 'category', label: t('achievements.sortCategory') },
          { value: 'closest', label: t('achievements.sortClosest') },
          { value: 'rarest', label: t('achievements.sortRarest') },
          { value: 'recent', label: t('achievements.sortRecent') },
        ]}
      />
    </Box>
  );
}

// --- sections and cards ------------------------------------------------------------------

function CategorySection({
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
  const header = (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 1.5 }}>
      {createElement(categoryIcon(category), { sx: { fontSize: 22, color: palette.primary } })}
      <Typography variant="h6" component="h2" sx={{ fontWeight: 900 }}>
        {t(`achievementCategory.${category}`)}
      </Typography>
      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', fontWeight: 700 }}>
        {counts.unlocked}/{counts.total}
      </Typography>
      {category === 'seasons' && (
        <InfoHint content={<SeasonsHelp />} label={t('achievementCategory.seasons')} />
      )}
      <Box sx={{ flex: 1, height: '1px', background: `linear-gradient(90deg, ${palette.borderStrong}, transparent)` }} />
    </Box>
  );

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

function CardGrid({ list }: { list: Achievement[] }) {
  // Knocking on locked secrets is an easter egg of its own.
  const unlockSecret = useUnlockSecret();
  const knocks = useRef(0);
  const onKnock = () => {
    knocks.current += 1;
    if (knocks.current === 7) unlockSecret('curious');
  };
  return (
    <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
      {list.map((achievement) => (
        <AchievementCard key={achievement.id} achievement={achievement} onKnock={onKnock} />
      ))}
    </Box>
  );
}

function AchievementCard({ achievement, onKnock }: { achievement: Achievement; onKnock: () => void }) {
  const t = useT();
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
        gap: 1.75,
        p: 1.75,
        borderRadius: 2.5,
        border: `1px solid ${accent ? `${accent}40` : palette.border}`,
        background: accent
          ? `linear-gradient(135deg, ${accent}14, ${palette.surface} 60%)`
          : palette.surface,
        transition: 'transform 0.15s ease, border-color 0.15s ease',
        '&:hover': { transform: 'translateY(-2px)', borderColor: accent ? `${accent}80` : palette.borderStrong },
        ...(rarity === 'Mythic' && {
          borderColor: 'transparent',
          background: `linear-gradient(${palette.surface}, ${palette.surface}) padding-box, linear-gradient(120deg, #ff4fd8, #7a5cff, #3de0ff, #ffe14a) border-box`,
        }),
      }}
    >
      {state.revealed ? (
        <DarkTooltip title={<TrackTooltipBody achievement={achievement} />}>
          <Box sx={{ pt: 0.25 }}>
            <TrackBadge achievement={achievement} size={64} />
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
            <TrackBadge achievement={achievement} size={64} />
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
                  sx={{ fontWeight: 800, lineHeight: 1.2, color: rarity ? palette.textOnDark : 'rgba(255,255,255,0.75)' }}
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
            <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 1 }}>
              <Typography variant="body1" sx={{ fontWeight: 800, color: 'rgba(255,255,255,0.7)', letterSpacing: 2 }}>
                ???
              </Typography>
              <RarityLabel rarity={achievement.tiers[0].rarity} />
            </Box>
            <Typography
              variant="caption"
              component="p"
              sx={{
                color: state.current ? RARITY_STYLE[state.current.rarity].ink : 'rgba(255,255,255,0.45)',
                fontWeight: state.current ? 700 : 400,
              }}
            >
              {state.current ? t('achievements.foundByFriend') : t('achievements.secretTitle')}
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.75, color: 'rgba(255,255,255,0.75)', fontStyle: 'italic' }}>
              {t('achievements.hint', { hint })}
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
}

// The easter egg: barely visible at the bottom of the page.
function HiddenEgg({ found }: { found: boolean }) {
  const unlockSecret = useUnlockSecret();
  const [cracked, setCracked] = useState(false);
  return (
    <Box sx={{ display: 'flex', justifyContent: 'flex-end', pt: 2 }}>
      <ButtonBase
        aria-hidden
        tabIndex={-1}
        onClick={() => {
          setCracked(true);
          unlockSecret('easter_egg');
        }}
        sx={{
          p: 0.5,
          borderRadius: '50%',
          opacity: found || cracked ? 0.5 : 0.06,
          color: found || cracked ? RARITY_STYLE.Gold.ink : palette.textOnDark,
          transition: 'opacity 0.4s ease',
          '&:hover': { opacity: found || cracked ? 1 : 0.25 },
        }}
      >
        {createElement(kindIcon('easter_egg'), {
          sx: { fontSize: 16, animation: cracked ? `${crack} 0.6s ease` : undefined },
        })}
      </ButtonBase>
    </Box>
  );
}

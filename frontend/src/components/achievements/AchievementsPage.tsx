'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { Alert, Box } from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { EmptyState } from '@/components/common/EmptyState';
import { SectionDivider } from '@/components/common/SectionDivider';
import { useLocale, useT } from '@/i18n';
import { useGetProfileStatsQuery } from '@/redux/api';
import { useAppSelector } from '@/redux/hooks';
import { ACHIEVEMENT_CATEGORIES, type Achievement, type AchievementCategory } from '@/types/profile';
import { getApiErrorMessage } from '@/utils/apiError';
import { CategoryNav } from './page/CategoryNav';
import { CategorySection } from './page/CategorySection';
import { Hero } from './page/Hero';
import { HiddenEgg } from './page/HiddenEgg';
import { Highlights } from './page/Highlights';
import { Toolbar } from './page/Toolbar';
import { type Filter, type Sort, type CategoryId, tierCounts, matchesFilter, searchText, sortTracks } from './page/filters';
import { useTimeEasterEggs } from './page/useTimeEasterEggs';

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

  // The field answers at once, the cards follow.
  const needle = useDeferredValue(query).trim().toLowerCase();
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
      <SectionDivider level="page" label={t('achievements.title')} />

      {isLoading && (
        <Loader label={t('loading.achievements')} />
      )}
      {isError && <Alert severity="error">{getApiErrorMessage(error, t('achievements.loadFailed'), t)}</Alert>}

      {data && !data.achievement_summary && <EmptyState title={t('profile.nothingVisible')} />}
      {data?.achievement_summary && (
        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: 'minmax(0, 1fr)' }}>
          <Hero summary={data.achievement_summary} achievements={achievements} />
          <Highlights achievements={achievements} />

          <Box
            sx={{
              display: 'grid',
              gap: 3,
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '250px minmax(0, 1fr)' },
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
                <EmptyState small title={needle ? t('achievements.noMatches') : t('achievements.empty')} />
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


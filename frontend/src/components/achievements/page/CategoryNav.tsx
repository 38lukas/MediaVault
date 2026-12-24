'use client';

import { Box, Chip, Typography } from '@mui/material';
import { SideNavItem } from '@/components/common/SideNavItem';
import { useT } from '@/i18n';
import { palette } from '@/lib/palette';
import { CONTROL_HEIGHT, OUTLINED_SELECTED, panelSx, TAB_IDLE } from '@/lib/theme';
import { type Achievement, type AchievementCategory } from '@/types/profile';
import { ProgressBar } from '../AchievementParts';
import { type CategoryId, categoryIcon, tierCounts } from './filters';

export function CategoryNav({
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
      <Box sx={{ display: { xs: 'flex', md: 'none' }, gap: 1, overflowX: 'auto', pb: 0.5, scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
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
          ...panelSx,
        }}
      >
        <Typography
          variant="overline"
          sx={{ px: 1.25, pt: 0.5, color: palette.textTertiary, letterSpacing: 1.4, lineHeight: 1.8 }}
        >
          {t('achievements.categories')}
        </Typography>
        {items.map(({ id, label, counts }) => (
          <SideNavItem
            key={id}
            label={label}
            icon={categoryIcon(id)}
            selected={selected === id}
            onClick={() => onSelect(id)}
            end={
              <Typography component="span" variant="caption" sx={{ fontWeight: 700, color: palette.textTertiary }}>
                {counts.unlocked}/{counts.total}
              </Typography>
            }
          >
            <Box sx={{ mt: 0.5 }}>
              <ProgressBar ratio={counts.total ? counts.unlocked / counts.total : 0} rarity={null} height={3} />
            </Box>
          </SideNavItem>
        ))}
      </Box>
    </Box>
  );
}

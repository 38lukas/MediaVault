'use client';

import { Box, Chip, IconButton, InputAdornment, TextField } from '@mui/material';
import { PillSelect } from '@/components/common/PillSelect';
import { useT } from '@/i18n';
import { CloseIcon, SearchIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { CONTROL_HEIGHT, OUTLINED_SELECTED, TAB_IDLE } from '@/lib/theme';
import { type Filter, type Sort } from './filters';

export function Toolbar({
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
        p: { xs: 1.5, sm: 2 },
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
        sx={{ flex: { xs: '1 1 100%', sm: '1 1 240px' }, minWidth: { xs: 0, sm: 200 } }}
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


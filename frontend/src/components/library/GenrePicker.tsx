'use client';

import { useMemo, useState } from 'react';
import { Box, ButtonBase, InputAdornment, TextField, Typography } from '@mui/material';
import { FilterPill } from '@/components/library/FilterPill';
import { useLocale, useT } from '@/i18n';
import { SearchIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { PILL_RADIUS } from '@/lib/theme';
import type { MediaItem } from '@/types/media';
import { normalizeSearchText } from '@/utils/fuzzySearch';
import { countGenres, genreLabel, matchesGenres, NO_GENRE, type GenreKey, type GenreMode } from '@/utils/genres';

// From this many genres on a search field appears.
const SEARCH_FROM = 13;

interface GenrePickerProps {
  // Entries that match every other filter; the counts come from these.
  items: readonly MediaItem[];
  value: readonly GenreKey[];
  mode: GenreMode;
  onChange: (genres: GenreKey[]) => void;
  onModeChange: (mode: GenreMode) => void;
  // Genres shown before "n more".
  limit: number;
  // Puts the search in the header row and focuses it (popover); otherwise it appears once expanded.
  searchFirst?: boolean;
}

// Genre pills with counts, most frequent first, plus an any/all switch once two are selected.
// It counts on render, so mount it only while it is visible.
export function GenrePicker({ items, value, mode, onChange, onModeChange, limit, searchFirst = false }: GenrePickerProps) {
  const t = useT();
  const locale = useLocale();
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);

  const total = useMemo(() => countGenres(items), [items]);
  const counts = useMemo(
    () => (mode === 'all' ? countGenres(items.filter((item) => matchesGenres(item, value, mode))) : total),
    [items, value, mode, total],
  );
  // Ordered by the counts without the genre selection, so pills keep their place while selecting.
  const options = useMemo(
    () =>
      [...new Set([...total.keys(), ...value])]
        .map((key) => ({ key, label: genreLabel(t, key), total: total.get(key) ?? 0 }))
        .sort(
          (a, b) =>
            Number(a.key === NO_GENRE) - Number(b.key === NO_GENRE) ||
            b.total - a.total ||
            a.label.localeCompare(b.label, locale),
        ),
    [total, value, t, locale],
  );

  const showSearch = options.length >= SEARCH_FROM && (searchFirst || expanded);
  const search = showSearch ? normalizeSearchText(query) : '';
  const available = options.filter(
    ({ key, label }) =>
      (value.includes(key) || (counts.get(key) ?? 0) > 0) && normalizeSearchText(label).includes(search),
  );
  // One leftover pill takes no more room than the "1 more" pill.
  const capped = !expanded && !search && available.length > limit + 1;
  const visible = capped
    ? available.filter(({ key }, index) => index < limit || value.includes(key) || key === NO_GENRE)
    : available;
  const hiddenCount = available.length - visible.length;

  const toggle = (key: GenreKey) =>
    onChange(value.includes(key) ? value.filter((genre) => genre !== key) : [...value, key]);

  const searchField = (
    <TextField
      size="small"
      fullWidth
      autoFocus={searchFirst}
      placeholder={t('library.genreSearch')}
      value={query}
      onChange={(event) => setQuery(event.target.value)}
      slotProps={{
        htmlInput: { 'aria-label': t('library.genreSearch') },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" />
            </InputAdornment>
          ),
        },
      }}
    />
  );

  const pill = ({ key, label }: { key: GenreKey; label: string }) => {
    const selected = value.includes(key);
    return (
      <FilterPill
        key={key}
        selected={selected}
        dashed={key === NO_GENRE}
        aria-pressed={selected}
        onClick={() => toggle(key)}
        sx={{ maxWidth: '100%', flexShrink: 1, minWidth: 0 }}
      >
        <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {label}
        </Box>
        <Box component="span" sx={{ opacity: 0.55, fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>
          {counts.get(key) ?? 0}
        </Box>
      </FilterPill>
    );
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      {/* Fixed height: the switch must not push the pills away under the pointer. */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          minHeight: searchFirst && showSearch ? 40 : 32,
          // Stays in place while a long list scrolls in the popover; the offsets cover its padding.
          ...(searchFirst && {
            position: 'sticky',
            top: -14,
            zIndex: 1,
            mt: '-14px',
            pt: '14px',
            pb: 1,
            mb: -1,
            boxSizing: 'content-box',
            backgroundColor: palette.surfaceElevated,
          }),
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          {searchFirst && showSearch ? (
            searchField
          ) : (
            <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
              {t('library.genre')}
            </Typography>
          )}
        </Box>
        {value.length >= 2 && (
          <Box
            role="group"
            aria-label={t('library.genreModeAria')}
            sx={{
              display: 'flex',
              p: '2px',
              flexShrink: 0,
              borderRadius: `${PILL_RADIUS}px`,
              border: `1px solid ${palette.borderMuted}`,
            }}
          >
            {(['any', 'all'] as const).map((option) => (
              <ButtonBase
                key={option}
                aria-pressed={mode === option}
                onClick={() => onModeChange(option)}
                sx={{
                  height: { xs: 32, sm: 26 },
                  px: 1.25,
                  borderRadius: `${PILL_RADIUS}px`,
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: mode === option ? palette.primary : 'text.secondary',
                  backgroundColor: mode === option ? palette.selectedBg : 'transparent',
                  '&:hover': { color: palette.primary },
                  '&.Mui-focusVisible': { outline: `2px solid ${palette.primary}` },
                }}
              >
                {t(option === 'any' ? 'library.genreAny' : 'library.genreAll')}
              </ButtonBase>
            ))}
          </Box>
        )}
      </Box>
      {!searchFirst && showSearch && searchField}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {visible.filter(({ key }) => key !== NO_GENRE).map(pill)}
        {hiddenCount > 0 && (
          <FilterPill onClick={() => setExpanded(true)} sx={{ borderColor: 'transparent' }}>
            + {t('library.genreMore', { count: hiddenCount })}
          </FilterPill>
        )}
        {visible.filter(({ key }) => key === NO_GENRE).map(pill)}
        {visible.length === 0 && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {t(search ? 'library.genreNoMatch' : 'library.genreNone')}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

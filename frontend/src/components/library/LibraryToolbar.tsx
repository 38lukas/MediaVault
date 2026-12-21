'use client';

import { startTransition, useCallback, useState } from 'react';
import {
  Box,
  Badge,
  Button,
  Chip,
  Drawer,
  IconButton,
  InputAdornment,
  SvgIcon,
  TextField,
} from '@mui/material';
import {
  ArrowDownwardIcon,
  ArrowUpwardIcon,
  CasinoOutlinedIcon,
  CloseIcon,
  FavoriteIcon,
  FilterListOffIcon,
  SearchIcon,
  SORT_FIELD_ICONS,
  TYPE_FILTER_ICONS,
} from '@/lib/icons';
import FilterListIcon from '@mui/icons-material/FilterList';
import { StarRating } from '@/components/common/StarRating';
import { OptionSelect } from '@/components/media/mediaModal/overview/OptionSelect';
import { MultiFilterSelect } from '@/components/library/MultiFilterSelect';
import { StatusMultiSelect } from '@/components/library/StatusMultiSelect';
import { RandomPickDialog } from '@/components/library/RandomPickDialog';
import { useT } from '@/i18n';
import { useIsMobile } from '@/lib/useIsMobile';
import { sortFieldLabel, typeFilterLabel } from '@/i18n/labels';
import { palette } from '@/lib/palette';
import { CONTROL_HEIGHT, OUTLINED_IDLE, OUTLINED_SELECTED, TAB_IDLE } from '@/lib/theme';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { useGetMediaEntriesQuery } from '@/redux/api';
import { openCreateMediaModal, openEditMediaModal } from '@/redux/slices/mediaModalSlice';
import {
  setRatingFilter,
  setFavoritesOnly,
  setSearchQuery,
  setSortDirection,
  setSortField,
  setStatusFilter,
  setTypeFilter,
} from '@/redux/slices/libraryUiSlice';
import {
  RATING_FILTER_UNRATED,
  SORT_FIELDS,
  TYPE_FILTERS,
  statusesForTypeFilter,
} from '@/types/media';

// Rating dropdown options: unrated, favorites (heart), then DB ratings best first.
const FAVORITES_OPTION = 'favorites';
const RATING_OPTIONS: string[] = [RATING_FILTER_UNRATED, FAVORITES_OPTION, ...[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map(String)];


// Library toolbar: search and add on top, then media type chips with status / rating / sort filters.
export function LibraryToolbar() {
  const dispatch = useAppDispatch();
  const t = useT();
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const username = useAppSelector((state) => state.auth.username);
  const { data: items = [] } = useGetMediaEntriesQuery(undefined, { skip: !username });
  const isMobile = useIsMobile();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const {
    typeFilter,
    statusFilter,
    ratingFilter,
    favoritesOnly,
    sortField,
    sortDirection,
    searchQuery,
  } = useAppSelector((state) => state.libraryUi);

  const statusOptions = statusesForTypeFilter(typeFilter);
  const hasActiveFilters =
    typeFilter !== 'All' || statusFilter.length > 0 ||
    ratingFilter.length > 0 ||
    favoritesOnly ||
    searchQuery !== '';

  // Keep filter UI responsive while the grid catches up.
  const deferDispatch = useCallback(
    (action: Parameters<typeof dispatch>[0]) => {
      startTransition(() => {
        dispatch(action);
      });
    },
    [dispatch]
  );

  const resetFilters = () => {
    dispatch(setSearchQuery(''));
    startTransition(() => {
      dispatch(setTypeFilter('All'));
      dispatch(setStatusFilter([]));
      dispatch(setRatingFilter([]));
      dispatch(setFavoritesOnly(false));
    });
  };

  // Status / rating / sort controls, rendered once: inline on sm+ and inside the filter drawer on phones.
  const filterControls = (
    <>
        <Box sx={{ width: { xs: '100%', sm: 170 }, ml: { xs: 0, sm: 0.5 } }}>
          <StatusMultiSelect
            label={t('library.status')}
            options={statusOptions}
            value={statusFilter}
            onChange={(statuses) => deferDispatch(setStatusFilter(statuses))}
          />
        </Box>

        <Box sx={{ width: { xs: '100%', sm: 150 } }}>
          <MultiFilterSelect
            label={t('library.rating')}
            options={RATING_OPTIONS}
            value={[...(favoritesOnly ? [FAVORITES_OPTION] : []), ...ratingFilter.map(String)]}
            onChange={(selected) => {
              deferDispatch(setFavoritesOnly(selected.includes(FAVORITES_OPTION)));
              deferDispatch(
                setRatingFilter(
                  selected
                    .filter((option) => option !== FAVORITES_OPTION)
                    .map((option) => (option === RATING_FILTER_UNRATED ? RATING_FILTER_UNRATED : Number(option)))
                )
              );
            }}
            renderOption={(option) =>
              option === FAVORITES_OPTION ? (
                <FavoriteIcon
                  aria-label={t('library.favorites')}
                  titleAccess={t('library.favorites')}
                  sx={{ fontSize: 22, color: palette.primary }}
                />
              ) : option === RATING_FILTER_UNRATED ? (
                t('rating.unrated')
              ) : (
                <StarRating value={Number(option)} readOnly size="small" />
              )
            }
          />
        </Box>

        <Box sx={{ display: 'flex', gap: 0.75, width: { xs: '100%', sm: 190 } }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <OptionSelect
              label={t('library.sortBy')}
              options={SORT_FIELDS}
              value={sortField}
              onChange={(field) => deferDispatch(setSortField(field))}
              renderOption={(field) => {
                const Icon = SORT_FIELD_ICONS[field];
                return (
                  <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
                    <Icon sx={{ fontSize: 18, color: 'text.secondary' }} />
                    {sortFieldLabel(t, field)}
                  </Box>
                );
              }}
            />
          </Box>
          <IconButton
            aria-label={
              sortDirection === 'asc'
                ? t('library.ascendingAria')
                : t('library.descendingAria')
            }
            title={sortDirection === 'asc' ? t('library.ascending') : t('library.descending')}
            onClick={() =>
              deferDispatch(setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc'))
            }
            sx={{
              width: CONTROL_HEIGHT,
              height: CONTROL_HEIGHT,
              borderRadius: 2,
              border: '1px solid',
              ...OUTLINED_IDLE,
            }}
          >
            {sortDirection === 'asc' ? (
              <ArrowUpwardIcon fontSize="small" />
            ) : (
              <ArrowDownwardIcon fontSize="small" />
            )}
          </IconButton>
        </Box>

    </>
  );

  const resetButton = hasActiveFilters && (
    <Button
      color="inherit"
      size="small"
      startIcon={<FilterListOffIcon />}
      onClick={resetFilters}
      sx={{ color: 'text.secondary' }}
    >
      {t('library.reset')}
    </Button>
  );

  const activeFilterCount =
    statusFilter.length + ratingFilter.length + (favoritesOnly ? 1 : 0);

  const typePills = (
    <>
        {TYPE_FILTERS.map((type) => {
          const Icon = TYPE_FILTER_ICONS[type];
          const selected = typeFilter === type;
          return (
            <Chip
              key={type}
              icon={<Icon sx={{ fontSize: 18 }} />}
              label={typeFilterLabel(t, type)}
              clickable
              onClick={() => deferDispatch(setTypeFilter(type))}
              variant="outlined"
              aria-pressed={selected}
              sx={{
                height: CONTROL_HEIGHT,
                px: 0.5,
                flexShrink: 0,
                // Same look as the media modal tabs.
                ...(selected ? OUTLINED_SELECTED : TAB_IDLE),
                '& .MuiChip-icon': { color: 'inherit' },
              }}
            />
          );
        })}

    </>
  );

  // Random pick and add buttons: next to the search on sm+, in the third row on phones.
  const actionButtons = (
    <>
        <Button
          variant="outlined"
          startIcon={<CasinoOutlinedIcon fontSize="small" />}
          title={t('library.pickForMeTitle')}
          onClick={() => setPickerOpen(true)}
          aria-label={t('library.pickForMe')}
          sx={{
            height: CONTROL_HEIGHT,
            minHeight: 40,
            ...OUTLINED_IDLE,
            minWidth: { xs: 40, sm: 64 },
            px: { xs: 0, sm: 2 },
            '& .MuiButton-startIcon': { mr: { xs: 0, sm: 1 }, ml: { xs: 0, sm: -0.5 } },
          }}
        >
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            {t('library.pickForMe')}
          </Box>
        </Button>

        {!viewingAs && (
          <Button
            variant="contained"
            startIcon={
              <SvgIcon fontSize="small">
                <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
              </SvgIcon>
            }
            onClick={() => dispatch(openCreateMediaModal())}
          >
            {t('library.addMedia')}
          </Button>
        )}
    </>
  );

  return (
    <Box
      sx={{
        mb: 3,
        p: 2,
        borderRadius: 2,
        border: `1px solid ${palette.border}`,
        backgroundColor: palette.surface,
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
        <TextField
          size="small"
          placeholder={t('library.searchPlaceholder')}
          value={searchQuery}
          onChange={(e) => dispatch(setSearchQuery(e.target.value))}
          sx={{ flex: { xs: '1 1 100%', sm: '1 1 260px' }, minWidth: { xs: 0, sm: 200 } }}
          slotProps={{
            htmlInput: { 'aria-label': t('library.searchAria') },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
              endAdornment: searchQuery ? (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    edge="end"
                    aria-label={t('library.clearSearch')}
                    onClick={() => dispatch(setSearchQuery(''))}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ) : undefined,
            },
          }}
        />

        {!isMobile && actionButtons}
      </Box>

      {isMobile ? (
        <>
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              overflowX: 'auto',
              scrollbarWidth: 'none',
              '&::-webkit-scrollbar': { display: 'none' },
              mx: -0.5,
              px: 0.5,
            }}
          >
            {typePills}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Button
              variant="outlined"
              startIcon={
                <Badge color="primary" badgeContent={activeFilterCount} invisible={activeFilterCount === 0}>
                  <FilterListIcon fontSize="small" />
                </Badge>
              }
              onClick={() => setFiltersOpen(true)}
              sx={{ height: CONTROL_HEIGHT, minHeight: 40, flex: 1, ...OUTLINED_IDLE }}
            >
              {t('library.filters')}
            </Button>
            {actionButtons}
          </Box>
          <Drawer
            anchor="bottom"
            open={filtersOpen}
            onClose={() => setFiltersOpen(false)}
            slotProps={{
              paper: {
                sx: {
                  borderTopLeftRadius: 16,
                  borderTopRightRadius: 16,
                  maxHeight: '85vh',
                  overflowY: 'auto',
                  pb: 'env(safe-area-inset-bottom)',
                },
              },
            }}
          >
            <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
              {filterControls}
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                {resetButton || <span />}
                <Button variant="contained" onClick={() => setFiltersOpen(false)}>
                  {t('library.done')}
                </Button>
              </Box>
            </Box>
          </Drawer>
        </>
      ) : (
        <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
          {typePills}
          {filterControls}
          <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 0.5 }}>{resetButton}</Box>
        </Box>
      )}
      {pickerOpen && (
        <RandomPickDialog
          open
          items={items}
          initialTypeFilter={typeFilter}
          onClose={() => setPickerOpen(false)}
          onOpenItem={(item) => {
            setPickerOpen(false);
            dispatch(openEditMediaModal(item));
          }}
        />
      )}
    </Box>
  );
}

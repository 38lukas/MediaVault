'use client';

import { useState, type ReactNode } from 'react';
import {
  Box,
  Button,
  Drawer,
  IconButton,
  InputAdornment,
  InputBase,
  MenuItem,
  Select,
  SvgIcon,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import FilterListIcon from '@mui/icons-material/FilterList';
import {
  ArrowDownwardIcon,
  ArrowUpwardIcon,
  CasinoOutlinedIcon,
  CloseIcon,
  ExpandMoreIcon,
  FavoriteBorderIcon,
  FavoriteIcon,
  SearchIcon,
  SORT_FIELD_ICONS,
  TYPE_FILTER_ICONS,
} from '@/lib/icons';
import { ServiceLogo } from '@/components/common/ServiceLogo';
import { StatusLabel } from '@/components/common/StatusLabel';
import { FilterPill } from '@/components/library/FilterPill';
import { FilterPopover } from '@/components/library/FilterPopover';
import { GenrePicker } from '@/components/library/GenrePicker';
import { RandomPickDialog } from '@/components/library/RandomPickDialog';
import { useTypeFilter } from '@/components/library/useTypeFilter';
import { useT } from '@/i18n';
import { sortFieldLabel, statusLabel, typeFilterLabel } from '@/i18n/labels';
import { palette } from '@/lib/palette';
import { CONTROL_HEIGHT, CONTROL_RADIUS, OUTLINED_IDLE, OUTLINED_SELECTED, panelSx } from '@/lib/theme';
import { useCloseOnBack } from '@/lib/useCloseOnBack';
import { useIsMobile } from '@/lib/useIsMobile';
import { useOwnSettings } from '@/lib/useOwnSettings';
import { RARITIES, RARITY } from '@/lib/rarity';
import { RarityName } from '@/components/common/StarRating';
import { useOwnRatingsHidden, useRatingFormat } from '@/lib/useRatingFormat';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { openCreateMediaModal, openEditMediaModal } from '@/redux/slices/mediaModalSlice';
import {
  resetFilters,
  setFavoritesOnly,
  setGenreFilter,
  setGenreMode,
  setRatingFilter,
  setSearchQuery,
  setSortDirection,
  setSortField,
  setStatusFilter,
  setStreamingFilter,
  setTypeFilter,
} from '@/redux/slices/libraryUiSlice';
import {
  RATING_FILTER_UNRATED,
  SORT_FIELDS,
  statusesForTypeFilter,
  type MediaItem,
  type RatingFilter,
  type SortField,
} from '@/types/media';
import { genreLabel } from '@/utils/genres';
import type { StreamingOption } from '@/utils/streaming';

// Each choice stands for one rating, or for all ratings of a rarity.
const RATING_OPTIONS: RatingFilter[][] = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, RATING_FILTER_UNRATED].map((rating) => [
  rating as RatingFilter,
]);
const RARITY_OPTIONS: RatingFilter[][] = [
  ...[...RARITIES].reverse().map((rarity) => [...RARITY[rarity].ratings]),
  [RATING_FILTER_UNRATED],
];

// Width from which the type pills and the filter pills fit in one row.
const ONE_ROW = '@media (min-width: 1260px)';

function toggled<T>(values: readonly T[], value: T): T[] {
  return values.includes(value) ? values.filter((other) => other !== value) : [...values, value];
}

interface LibraryToolbarProps {
  items: readonly MediaItem[];
  // Entries that match every filter except the genres.
  genreItems: readonly MediaItem[];
  // Streaming services of the entries that match every filter except streaming and genres.
  streamingOptions: readonly StreamingOption[];
  // Titles shown with all filters applied.
  matchCount: number;
}

// Library toolbar: search, sort and actions, then type and filter pills, then the active filters.
// On phones the filters and sorting move into a drawer.
export function LibraryToolbar({ items, genreItems, streamingOptions, matchCount }: LibraryToolbarProps) {
  const dispatch = useAppDispatch();
  const t = useT();
  const isMobile = useIsMobile();
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  useCloseOnBack(drawerOpen && isMobile, () => setDrawerOpen(false));
  const { types, typeFilter } = useTypeFilter();
  const ownServices = useOwnSettings().streaming_services ?? [];
  const [allServices, setAllServices] = useState(false);
  const {
    statusFilter,
    ratingFilter,
    genreFilter,
    genreMode,
    streamingFilter,
    favoritesOnly,
    sortField,
    sortDirection,
    searchQuery,
  } = useAppSelector((state) => state.libraryUi);

  const ratingFormat = useRatingFormat();
  const ratingsHidden = useOwnRatingsHidden();
  const byRarity = ratingFormat.display === 'rarity';
  const ratingTitle = t(byRarity ? 'library.rarity' : 'library.rating');
  const ratingOptions = byRarity ? RARITY_OPTIONS : RATING_OPTIONS;
  const isChosen = (option: RatingFilter[]) => option.some((rating) => ratingFilter.includes(rating));
  const chosenRatings = ratingOptions.filter(isChosen);
  const toggleRating = (option: RatingFilter[]) => {
    const others = ratingFilter.filter((rating) => !option.includes(rating));
    dispatch(setRatingFilter(isChosen(option) ? others : [...others, ...option]));
  };

  const activeFilterCount =
    statusFilter.length + chosenRatings.length + genreFilter.length + streamingFilter.length + (favoritesOnly ? 1 : 0);

  const ratingName = (rating: RatingFilter) =>
    rating === RATING_FILTER_UNRATED ? t('rating.unrated') : ratingFormat.label(rating);
  const ratingContent = (rating: RatingFilter) =>
    rating === RATING_FILTER_UNRATED ? (
      t('rating.unrated')
    ) : byRarity ? (
      <RarityName value={rating} small />
    ) : (
      <>
        {ratingFormat.number(rating)}
        <Box component="span" sx={{ color: palette.primary }}>
          ★
        </Box>
      </>
    );

  const typePills = types.map((type) => {
    const Icon = TYPE_FILTER_ICONS[type];
    return (
      <FilterPill
        key={type}
        selected={typeFilter === type}
        aria-pressed={typeFilter === type}
        onClick={() => dispatch(setTypeFilter(type))}
      >
        <Icon sx={{ fontSize: 17 }} />
        {typeFilterLabel(t, type)}
      </FilterPill>
    );
  });

  const statusPills = (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
      {statusesForTypeFilter(typeFilter).map((status) => (
        <FilterPill
          key={status}
          selected={statusFilter.includes(status)}
          aria-pressed={statusFilter.includes(status)}
          onClick={() => dispatch(setStatusFilter(toggled(statusFilter, status)))}
        >
          <StatusLabel status={status} />
        </FilterPill>
      ))}
    </Box>
  );

  const ratingPills = (
    <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${byRarity ? 2 : 5}, 1fr)`, gap: 1 }}>
      {ratingOptions.map((option) => (
        <FilterPill
          key={option[0]}
          selected={isChosen(option)}
          aria-pressed={isChosen(option)}
          aria-label={ratingName(option[0])}
          onClick={() => toggleRating(option)}
          sx={option[0] === RATING_FILTER_UNRATED && !byRarity ? { gridColumn: '1 / -1' } : { px: 0 }}
        >
          {ratingContent(option[0])}
        </FilterPill>
      ))}
    </Box>
  );

  const genrePicker = (
    <GenrePicker
      items={genreItems}
      value={genreFilter}
      mode={genreMode}
      onChange={(genres) => dispatch(setGenreFilter(genres))}
      onModeChange={(mode) => dispatch(setGenreMode(mode))}
      limit={isMobile ? 16 : 24}
      searchFirst={!isMobile}
    />
  );

  // The user's own services first; the others wait behind "n more".
  const own = streamingOptions.filter(
    ({ service }) => ownServices.includes(service.name) || streamingFilter.includes(service.id),
  );
  const shownServices = allServices || own.length === 0 ? streamingOptions : own;
  const hiddenServices = streamingOptions.length - shownServices.length;

  const streamingPills = (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
      {shownServices.map(({ service, count }) => (
        <FilterPill
          key={service.id}
          selected={streamingFilter.includes(service.id)}
          aria-pressed={streamingFilter.includes(service.id)}
          onClick={() => dispatch(setStreamingFilter(toggled(streamingFilter, service.id)))}
          sx={{ pl: service.logo ? 0.75 : undefined }}
        >
          <ServiceLogo service={service} size={20} />
          {service.name}
          <Box component="span" sx={{ opacity: 0.55, fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>
            {count}
          </Box>
        </FilterPill>
      ))}
      {hiddenServices > 0 && (
        <FilterPill onClick={() => setAllServices(true)} sx={{ borderColor: 'transparent' }}>
          + {t('library.streamingMore', { count: hiddenServices })}
        </FilterPill>
      )}
    </Box>
  );
  // Games and books have no services, so the filter disappears with them.
  const showStreaming = streamingOptions.length > 0;

  const favoritesPill = (
    <FilterPill
      selected={favoritesOnly}
      aria-pressed={favoritesOnly}
      onClick={() => dispatch(setFavoritesOnly(!favoritesOnly))}
      sx={{ alignSelf: 'flex-start' }}
    >
      {favoritesOnly ? <FavoriteIcon sx={{ fontSize: 16 }} /> : <FavoriteBorderIcon sx={{ fontSize: 16 }} />}
      {t('library.favorites')}
    </FilterPill>
  );

  const sortControl = (
    <Box
      sx={{
        display: 'flex',
        flexGrow: 1,
        alignItems: 'stretch',
        height: CONTROL_HEIGHT,
        borderRadius: `${CONTROL_RADIUS}px`,
        border: `1px solid ${palette.borderMuted}`,
        transition: 'border-color 150ms',
        '&:hover, &:focus-within': { borderColor: palette.primary },
      }}
    >
      <Select<SortField>
        value={sortField}
        onChange={(event) => dispatch(setSortField(event.target.value as SortField))}
        input={<InputBase />}
        IconComponent={ExpandMoreIcon}
        inputProps={{ 'aria-label': t('library.sortBy') }}
        sx={{
          flex: 1,
          fontSize: '0.875rem',
          fontWeight: 600,
          '& .MuiSelect-select': { display: 'flex', alignItems: 'center', py: 0, pl: 1.5, pr: '34px !important' },
          '& .MuiSelect-icon': { right: 10, fontSize: 18 },
        }}
      >
        {SORT_FIELDS.filter((field) => field !== 'rating' || !ratingsHidden).map((field) => {
          const Icon = SORT_FIELD_ICONS[field];
          return (
            <MenuItem key={field} value={field}>
              <Icon sx={{ fontSize: 18, mr: 1, color: 'text.secondary' }} />
              {sortFieldLabel(t, field)}
            </MenuItem>
          );
        })}
      </Select>
      <Tooltip title={t(sortDirection === 'asc' ? 'library.ascending' : 'library.descending')}>
        <IconButton
          aria-label={t(sortDirection === 'asc' ? 'library.ascendingAria' : 'library.descendingAria')}
          onClick={() => dispatch(setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc'))}
          sx={{
            width: CONTROL_HEIGHT,
            minHeight: 0,
            borderRadius: `0 ${CONTROL_RADIUS - 1}px ${CONTROL_RADIUS - 1}px 0`,
            borderLeft: `1px solid ${palette.borderMuted}`,
            color: palette.primary,
          }}
        >
          {sortDirection === 'asc' ? (
            <ArrowUpwardIcon sx={{ fontSize: 18 }} />
          ) : (
            <ArrowDownwardIcon sx={{ fontSize: 18 }} />
          )}
        </IconButton>
      </Tooltip>
    </Box>
  );

  const randomPickButton = (
    <Tooltip title={t('library.pickForMe')}>
      <IconButton
        aria-label={t('library.pickForMe')}
        onClick={() => setPickerOpen(true)}
        sx={{
          width: CONTROL_HEIGHT,
          height: CONTROL_HEIGHT,
          borderRadius: `${CONTROL_RADIUS}px`,
          border: '1px solid',
          ...OUTLINED_IDLE,
          '&:hover': { ...OUTLINED_IDLE['&:hover'], borderColor: palette.primary },
        }}
      >
        <CasinoOutlinedIcon sx={{ fontSize: 20 }} />
      </IconButton>
    </Tooltip>
  );

  const addButton = !viewingAs && (
    <Button
      variant="contained"
      startIcon={
        <SvgIcon fontSize="small">
          <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
        </SvgIcon>
      }
      aria-label={t('library.addMedia')}
      onClick={() => dispatch(openCreateMediaModal())}
      sx={{ flex: { xs: 1, sm: 'none' } }}
    >
      {t(isMobile ? 'common.add' : 'library.addMedia')}
    </Button>
  );

  const resetButton = (
    <Button
      color="inherit"
      size="small"
      onClick={() => dispatch(resetFilters())}
      sx={{ color: 'text.secondary', minHeight: { xs: CONTROL_HEIGHT, sm: 28 }, py: 0 }}
    >
      {t('library.reset')}
    </Button>
  );

  const removablePill = (key: string, name: string, onRemove: () => void, content?: ReactNode) => (
    <FilterPill
      key={key}
      small
      selected
      aria-label={t('library.removeFilterAria', { name })}
      onClick={onRemove}
      sx={{ maxWidth: 260 }}
    >
      {content ?? (
        <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {name}
        </Box>
      )}
      <CloseIcon sx={{ fontSize: 14 }} />
    </FilterPill>
  );

  const drawerSection = (title: string, content: ReactNode) => (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
        {title}
      </Typography>
      {content}
    </Box>
  );

  return (
    <Box
      sx={{
        mb: 3,
        p: 2,
        ...panelSx,
        display: 'flex',
        flexDirection: 'column',
        gap: 1.75,
      }}
    >
      {/* On narrow windows the controls wrap together and the sort control fills that line; otherwise the search grows. */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: { xs: 'nowrap', sm: 'wrap' } }}>
        <TextField
          size="small"
          placeholder={t('library.searchPlaceholder')}
          value={searchQuery}
          onChange={(e) => dispatch(setSearchQuery(e.target.value))}
          sx={{ flex: { xs: 1, sm: '999 1 260px' }, minWidth: 0 }}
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
        <Box sx={{ display: 'flex', gap: 1, flexGrow: { xs: 0, sm: 1 } }}>
          {!isMobile && sortControl}
          {randomPickButton}
          {!isMobile && addButton}
        </Box>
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
              mx: -2,
              px: 2,
              py: 0.5,
              my: -0.5,
            }}
          >
            {typePills}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Button
              variant="outlined"
              startIcon={<FilterListIcon fontSize="small" />}
              onClick={() => setDrawerOpen(true)}
              sx={{ flex: 1, minWidth: 0, ...(activeFilterCount > 0 && OUTLINED_SELECTED) }}
            >
              {activeFilterCount > 0 ? `${t('library.filters')} · ${activeFilterCount}` : t('library.filters')}
            </Button>
            {addButton}
          </Box>
          <Drawer
            anchor="bottom"
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            slotProps={{
              paper: {
                'aria-label': t('library.filters'),
                sx: { borderTopLeftRadius: 16, borderTopRightRadius: 16, maxHeight: '85dvh' },
              },
            }}
          >
            <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2.5, overflowY: 'auto' }}>
              {drawerSection(t('library.sortBy'), sortControl)}
              {drawerSection(t('library.status'), statusPills)}
              {!ratingsHidden && drawerSection(ratingTitle, ratingPills)}
              {showStreaming && drawerSection(t('library.streaming'), streamingPills)}
              {favoritesPill}
              {genrePicker}
            </Box>
            <Box
              sx={{
                display: 'flex',
                gap: 1,
                p: 2,
                pb: 'calc(16px + env(safe-area-inset-bottom))',
                borderTop: `1px solid ${palette.border}`,
              }}
            >
              {activeFilterCount > 0 && resetButton}
              <Button variant="contained" onClick={() => setDrawerOpen(false)} sx={{ flex: 1 }}>
                {t('library.showTitles', { count: matchCount })}
              </Button>
            </Box>
          </Drawer>
        </>
      ) : (
        <>
          <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, flexBasis: '100%', [ONE_ROW]: { flexBasis: 'auto' } }}>
              {typePills}
            </Box>
            <Box
              aria-hidden
              sx={{ display: 'none', width: '1px', height: 22, mx: 0.75, backgroundColor: palette.borderMuted, [ONE_ROW]: { display: 'block' } }}
            />
            <FilterPopover label={t('library.status')} count={statusFilter.length} width={380}>
              {statusPills}
            </FilterPopover>
            {!ratingsHidden && (
              <FilterPopover label={ratingTitle} count={chosenRatings.length} width={360}>
                {ratingPills}
              </FilterPopover>
            )}
            <FilterPopover label={t('library.genre')} count={genreFilter.length} width={430}>
              {genrePicker}
            </FilterPopover>
            {showStreaming && (
              <FilterPopover label={t('library.streaming')} count={streamingFilter.length} width={430}>
                {streamingPills}
              </FilterPopover>
            )}
            {favoritesPill}
          </Box>

          {activeFilterCount > 0 && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 1,
                pt: 1.5,
                borderTop: `1px solid ${palette.border}`,
              }}
            >
              <Typography role="status" variant="body2" sx={{ fontWeight: 700, mr: 0.5 }}>
                {t('library.titleCount', { count: matchCount })}
              </Typography>
              {statusFilter.map((status) =>
                removablePill(
                  `status-${status}`,
                  statusLabel(t, status),
                  () => dispatch(setStatusFilter(toggled(statusFilter, status))),
                  <StatusLabel status={status} />,
                ),
              )}
              {chosenRatings.map((option) =>
                removablePill(
                  `rating-${option[0]}`,
                  ratingName(option[0]),
                  () => toggleRating(option),
                  ratingContent(option[0]),
                ),
              )}
              {genreFilter.map((genre) =>
                removablePill(`genre-${genre}`, genreLabel(t, genre), () =>
                  dispatch(setGenreFilter(toggled(genreFilter, genre))),
                ),
              )}
              {streamingFilter.map((id) => {
                const service = streamingOptions.find((option) => option.service.id === id)?.service;
                return removablePill(
                  `streaming-${id}`,
                  service?.name ?? t('library.streaming'),
                  () => dispatch(setStreamingFilter(toggled(streamingFilter, id))),
                );
              })}
              {favoritesOnly &&
                removablePill('favorites', t('library.favorites'), () => dispatch(setFavoritesOnly(false)))}
              {resetButton}
            </Box>
          )}
        </>
      )}
      {pickerOpen && (
        <RandomPickDialog
          open
          items={items}
          initialTypeFilter={typeFilter}
          initialGenres={genreFilter}
          initialGenreMode={genreMode}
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

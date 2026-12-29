'use client';

import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Box, Button, Stack } from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { MediaGrid } from '@/components/media/MediaGrid';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadError } from '@/components/common/LoadError';
import { SectionDivider } from '@/components/common/SectionDivider';
import { LibraryToolbar } from '@/components/library/LibraryToolbar';
import {
  finishedMonthKey,
  finishedYearKey,
  formatFinishedMonthLabel,
  formatFinishedYearLabel,
  formatLastPlayedLabel,
  formatRatingLabel,
  groupConsecutive,
  lastPlayedSectionKey,
  raritySectionKey,
  ratingSectionKey,
  statusSectionKey,
  type LibrarySection,
} from '@/utils/mediaGrouping';
import { Unfold } from '@/components/common/Unfold';
import { visuallyHidden } from '@/lib/theme';
import { getApiErrorMessage } from '@/utils/apiError';
import { creditNames, EXACT_MATCH, fuzzyScores, normalizeSearchText } from '@/utils/fuzzySearch';
import { matchesGenres } from '@/utils/genres';
import { CheckSalesButton } from './CheckSalesButton';
import { countServices, streamingInfo } from '@/utils/streaming';
import { useLocale, useT } from '@/i18n';
import { sortMediaItems } from '@/utils/mediaSort';
import { useTypeFilter } from './useTypeFilter';
import { useStore } from 'react-redux';
import type { RootState } from '@/redux/store';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { resetFilters, setFolded, setRatingFilter, setScrollTop, setSortField, setTypeFilter } from '@/redux/slices/libraryUiSlice';
import { openCreateMediaModal, openEditMediaModal } from '@/redux/slices/mediaModalSlice';
import { useOwnRatingsHidden, useRatingDisplay } from '@/lib/useRatingFormat';
import { useGetLibraryStreamingQuery, useGetMediaEntriesQuery, useGetUserSettingsQuery } from '@/redux/api';
import {
  UNIFIED_STATUS_FILTERS,
  matchesStatusFilters,
  matchesTypeFilter,
  mediaDisplayTitle,
  RATING_FILTER_UNRATED,
  unifiedStatusLabel,
  type MediaItem,
  type RatingFilter,
} from '@/types/media';

const NO_ITEMS: MediaItem[] = [];
const NO_RATINGS: RatingFilter[] = [];
// Search score of entries found by franchise, studio or person instead of the title.
const CREDIT_MATCH = 1;

// Renders filtered/sorted library sections. All entries are preloaded at startup; status sections the user
// did not mark as "expanded" in the settings start collapsed, and their covers are only drawn once expanded.
export function LibraryView() {
  const dispatch = useAppDispatch();
  const t = useT();
  const locale = useLocale();
  const username = useAppSelector((state) => state.auth.username);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const {
    data: items = NO_ITEMS,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetMediaEntriesQuery(undefined, { skip: !username });
  const { data: settings } = useGetUserSettingsQuery(undefined, { skip: !username });
  // A big library is looked up in parts the first time, so ask until everything is there.
  const [askAgain, setAskAgain] = useState(false);
  const { data: streaming, isError: streamingFailed } = useGetLibraryStreamingQuery(undefined, {
    skip: !username,
    pollingInterval: askAgain ? 1500 : 0,
  });
  const streamingPending = streaming?.complete === false && !streamingFailed;
  if (streamingPending !== askAgain) setAskAgain(streamingPending);
  // Status sections that start expanded; everything if never configured.
  const expandedLabels: readonly string[] = settings?.library_loaded_statuses ?? UNIFIED_STATUS_FILTERS;

  const chosenType = useAppSelector((state) => state.libraryUi.typeFilter);
  const { typeFilter } = useTypeFilter();
  // Chosen in a friend's library or before the type was switched off; its statuses must not linger either.
  useEffect(() => {
    if (typeFilter !== chosenType) dispatch(setTypeFilter(typeFilter));
  }, [dispatch, typeFilter, chosenType]);
  const statusFilter = useAppSelector((state) => state.libraryUi.statusFilter);
  // With the own ratings off nothing may be filtered or sorted by them, or the order would give them away.
  const ratingsHidden = useOwnRatingsHidden();
  const chosenRatings = useAppSelector((state) => state.libraryUi.ratingFilter);
  const ratingFilter = ratingsHidden ? NO_RATINGS : chosenRatings;
  const genreFilter = useAppSelector((state) => state.libraryUi.genreFilter);
  const genreMode = useAppSelector((state) => state.libraryUi.genreMode);
  const streamingFilter = useAppSelector((state) => state.libraryUi.streamingFilter);
  const favoritesOnly = useAppSelector((state) => state.libraryUi.favoritesOnly);
  const chosenSort = useAppSelector((state) => state.libraryUi.sortField);
  const sortField = ratingsHidden && chosenSort === 'rating' ? 'status' : chosenSort;
  useEffect(() => {
    if (ratingFilter !== chosenRatings && chosenRatings.length > 0) dispatch(setRatingFilter([]));
    if (sortField !== chosenSort) dispatch(setSortField(sortField));
  }, [dispatch, ratingFilter, chosenRatings, sortField, chosenSort]);
  const sortDirection = useAppSelector((state) => state.libraryUi.sortDirection);
  const searchQuery = useAppSelector((state) => state.libraryUi.searchQuery);

  // Defer heavy filter/sort work so toolbar clicks stay responsive.
  const deferredTypeFilter = useDeferredValue(typeFilter);
  const deferredStatusFilter = useDeferredValue(statusFilter);
  const deferredRatingFilter = useDeferredValue(ratingFilter);
  const deferredGenreFilter = useDeferredValue(genreFilter);
  const deferredGenreMode = useDeferredValue(genreMode);
  const deferredStreamingFilter = useDeferredValue(streamingFilter);
  const deferredFavoritesOnly = useDeferredValue(favoritesOnly);
  const deferredSortField = useDeferredValue(sortField);
  const deferredSortDirection = useDeferredValue(sortDirection);
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const isFilterPending =
    deferredTypeFilter !== typeFilter ||
    deferredStatusFilter !== statusFilter ||
    deferredRatingFilter !== ratingFilter ||
    deferredGenreFilter !== genreFilter ||
    deferredGenreMode !== genreMode ||
    deferredStreamingFilter !== streamingFilter ||
    deferredFavoritesOnly !== favoritesOnly ||
    deferredSortField !== sortField ||
    deferredSortDirection !== sortDirection ||
    deferredSearchQuery !== searchQuery;

  const credits = useMemo(() => new Map(items.map((item) => [item.id, creditNames(item)])), [items]);

  const filteredItems = useMemo(
    () =>
      items.filter((item) => {
        if (!matchesTypeFilter(item.media_type, deferredTypeFilter)) return false;
        if (!matchesStatusFilters(item.status, deferredStatusFilter)) return false;
        if (
          deferredRatingFilter.length > 0 &&
          !deferredRatingFilter.some((rating) =>
            rating === RATING_FILTER_UNRATED ? item.rating == null : item.rating === rating
          )
        ) {
          return false;
        }
        return !deferredFavoritesOnly || item.is_favorite;
      }),
    [items, deferredTypeFilter, deferredStatusFilter, deferredRatingFilter, deferredFavoritesOnly]
  );

  const searchScores = useMemo(() => {
    const query = normalizeSearchText(deferredSearchQuery);
    if (!deferredSearchQuery.trim()) return null;
    return fuzzyScores(filteredItems, deferredSearchQuery, (item, match) => {
      const score = Math.max(match(mediaDisplayTitle(item)), item.original_title ? match(item.original_title) : 0);
      // One or two letters would fit some name of nearly every entry.
      if (score > 0 || query.length < 3) return score;
      return credits.get(item.id)?.some((name) => match(name) > 0) ? CREDIT_MATCH : 0;
    });
  }, [filteredItems, credits, deferredSearchQuery]);

  // Everything except the streaming and genre filters; the counts in their pickers come from these.
  const searchedItems = useMemo(
    () => (searchScores ? filteredItems.filter((item) => searchScores.has(item)) : filteredItems),
    [filteredItems, searchScores]
  );
  const streamingOptions = useMemo(() => countServices(searchedItems, streaming), [searchedItems, streaming]);
  const genreItems = useMemo(
    () =>
      deferredStreamingFilter.length === 0
        ? searchedItems
        : searchedItems.filter((item) =>
            streamingInfo(item, streaming)?.services.some(({ id }) => deferredStreamingFilter.includes(id))
          ),
    [searchedItems, streaming, deferredStreamingFilter]
  );

  const droppedLast = useAppSelector((state) => state.settings.cardDetails.dropped);
  // Order inside a section. Dropped titles come last; a search puts its best matches first instead.
  // The chosen sort stays while searching; only a fully typed title moves up and franchise or studio hits move down.
  const orderInSection = useCallback(
    (list: MediaItem[]) => {
      if (!searchScores) {
        if (!droppedLast) return list;
        return [...list].sort((a, b) => Number(a.status === 'Dropped') - Number(b.status === 'Dropped'));
      }
      const rank = (item: MediaItem) => {
        const score = searchScores.get(item) ?? 0;
        return score >= EXACT_MATCH ? 2 : score > CREDIT_MATCH ? 1 : 0;
      };
      return [...list].sort((a, b) => rank(b) - rank(a));
    },
    [searchScores, droppedLast]
  );

  const visibleItems = useMemo(
    () =>
      genreItems
        .filter((item) => matchesGenres(item, deferredGenreFilter, deferredGenreMode))
        .sort((a, b) => sortMediaItems(a, b, deferredSortField, deferredSortDirection)),
    [genreItems, deferredGenreFilter, deferredGenreMode, deferredSortField, deferredSortDirection]
  );

  const byRarity = useRatingDisplay() === 'rarity';
  const sections = useMemo(() => {
    const inOrder = (groups: LibrarySection[]) =>
      groups.map((group) => ({ ...group, items: orderInSection(group.items) }));
    if (deferredSortField === 'status') {
      return inOrder(groupConsecutive(visibleItems, (item) =>
        statusSectionKey(item, deferredTypeFilter)
      ));
    }
    if (deferredSortField === 'months') {
      return inOrder(groupConsecutive(visibleItems, finishedMonthKey, (key) =>
        formatFinishedMonthLabel(key, t, locale)
      ));
    }
    if (deferredSortField === 'year') {
      return inOrder(groupConsecutive(visibleItems, finishedYearKey, (key) => formatFinishedYearLabel(key, t)));
    }
    if (deferredSortField === 'rating') {
      return inOrder(groupConsecutive(
        visibleItems,
        byRarity ? raritySectionKey : ratingSectionKey,
        (key) => formatRatingLabel(key, t),
        (item) => item.rating
      ));
    }
    if (deferredSortField === 'last_played') {
      return inOrder(groupConsecutive(visibleItems, lastPlayedSectionKey, (key) =>
        formatLastPlayedLabel(key, t)
      ));
    }
    return null;
  }, [visibleItems, deferredSortField, deferredTypeFilter, byRarity, t, locale, orderInSection]);

  const ungroupedItems = useMemo(() => orderInSection(visibleItems), [visibleItems, orderInSection]);

  const errorMessage = getApiErrorMessage(error, t('library.loadFailed'), t);
  const hideStatus = deferredSortField === 'status';
  const showBusy = isLoading || isFetching || isFilterPending;

  // Searching or filtering by status/rating/genre/favorites should show its results, so nothing stays collapsed then.
  const showEverything =
    deferredSearchQuery.trim() !== '' ||
    deferredStatusFilter.length > 0 ||
    deferredRatingFilter.length > 0 ||
    deferredStreamingFilter.length > 0 ||
    deferredGenreFilter.length > 0 ||
    deferredFavoritesOnly;

  const folded = useAppSelector((state) => state.libraryUi.folded);

  const isCollapsed = useCallback(
    (sectionId: string, statusKey: string | null) => {
      if (sectionId in folded) return folded[sectionId];
      if (statusKey == null || showEverything) return false;
      return !expandedLabels.includes(unifiedStatusLabel(statusKey));
    },
    [folded, showEverything, expandedLabels]
  );

  const toggleSection = useCallback((sectionId: string, collapsedNow: boolean) => {
    dispatch(setFolded({ section: sectionId, folded: !collapsedNow }));
  }, [dispatch]);

  // Back to where the library was left. Unvisited covers keep their space, so the place exists right away.
  const store = useStore<RootState>();
  useLayoutEffect(() => {
    const { username: owner, viewingAs: friend } = store.getState().auth;
    let top = store.getState().libraryUi.scrollTop;
    if (top > 0) window.scrollTo({ top, behavior: 'instant' });
    const path = window.location.pathname;
    // The back button already moves the page of the next address while this one is still shown.
    const onScroll = () => {
      if (window.location.pathname === path) top = window.scrollY;
    };
    const remember = () => {
      const { username: ownerNow, viewingAs: friendNow } = store.getState().auth;
      if (ownerNow === owner && friendNow === friend) store.dispatch(setScrollTop(top));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', remember);
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', remember);
      remember();
    };
  }, [store]);

  const handleItemClick = useCallback(
    (item: MediaItem) => {
      dispatch(openEditMediaModal(item));
    },
    [dispatch]
  );

  return (
    <>
      {/* The toolbar starts the page; screen readers still get its title. */}
      <Box component="h1" sx={visuallyHidden}>
        {t('nav.library')}
      </Box>
      <LibraryToolbar items={items} genreItems={genreItems} streamingOptions={streamingOptions} matchCount={visibleItems.length} />

      {isError && (
        <LoadError message={errorMessage} onRetry={refetch} sx={{ mb: 2 }} />
      )}

      <Box sx={{ position: 'relative', minHeight: isLoading ? 240 : undefined }}>
        {showBusy && (
          <Box
            sx={{
              position: isLoading ? 'relative' : 'absolute',
              inset: isLoading ? undefined : 0,
              zIndex: 2,
              display: 'flex',
              justifyContent: 'center',
              alignItems: isLoading ? 'center' : 'flex-start',
              pt: isLoading ? 0 : 3,
              py: isLoading ? 8 : undefined,
              pointerEvents: 'none',
              backgroundColor: isLoading
                ? 'transparent'
                : 'rgba(0, 0, 0, 0.18)',
              borderRadius: 2,
            }}
          >
            <Loader
              label={t(isLoading ? 'loading.library' : 'loading.libraryUpdating')}
              size={isLoading ? 'page' : 'section'}
              sx={{ py: 0 }}
            />
          </Box>
        )}

        {!isLoading && (!isError || items.length > 0) && (
          <Box
            sx={{
              opacity: isFilterPending || isFetching ? 0.55 : 1,
              transition: 'opacity 0.15s ease',
            }}
          >
            {visibleItems.length === 0 ? (
              items.length > 0 ? (
                <EmptyState
                  title={t('library.noMatchTitle')}
                  text={t('library.noMatchText')}
                  action={
                    <Button variant="outlined" onClick={() => dispatch(resetFilters())}>
                      {t('library.resetFilters')}
                    </Button>
                  }
                />
              ) : viewingAs ? (
                <EmptyState title={t('library.emptyFriend')} />
              ) : (
                <EmptyState
                  title={t('library.emptyTitle')}
                  text={t('library.emptyText')}
                  action={
                    <Button variant="contained" onClick={() => dispatch(openCreateMediaModal())}>
                      {t('library.addMedia')}
                    </Button>
                  }
                />
              )
            ) : sections && sections.length > 0 ? (
              <Stack spacing={3}>
                {sections.map((section) => {
                  // Searching starts from open sections: clicks made outside of this search don't hide its results.
                  const sectionId = `${deferredSearchQuery.trim()}|${deferredSortField}:${section.key}`;
                  const collapsed = isCollapsed(sectionId, hideStatus ? section.key : null);
                  return (
                    <Box key={section.key}>
                      {section.label ? (
                        <SectionDivider
                          label={section.label}
                          rating={section.rating}
                          statusStyle={hideStatus}
                          collapsed={collapsed}
                          count={section.items.length}
                          onLabelClick={() => toggleSection(sectionId, collapsed)}
                          endAction={
                            hideStatus && section.key === 'Wishlist' && !viewingAs ? <CheckSalesButton /> : undefined
                          }
                        />
                      ) : null}
                      <Unfold open={!collapsed}>
                        <Box sx={{ pt: section.label ? 1.5 : 0 }}>
                          <MediaGrid items={section.items} onItemClick={handleItemClick} />
                        </Box>
                      </Unfold>
                    </Box>
                  );
                })}
              </Stack>
            ) : (
              <MediaGrid items={ungroupedItems} onItemClick={handleItemClick} />
            )}
          </Box>
        )}
      </Box>
    </>
  );
}

import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  RATING_FILTER_UNRATED,
  type CardSize,
  type RatingFilter,
  type SortDirection,
  type SortField,
  type TypeFilter,
} from '@/types/media';
import { CARD_SIZE_DEFAULT, SORT_FIELDS, TYPE_FILTERS, UNIFIED_STATUS_FILTERS, statusesForTypeFilter } from '@/types/media';
import type { GenreKey, GenreMode } from '@/utils/genres';
import { SORT_FIELD_DEFAULT_DIRECTION } from '@/utils/mediaSort';
import { clearUsername, enterFriendView, exitFriendView } from './authSlice';
import { userEndpoints } from '../api/userEndpoints';

interface LibraryUiState {
  cardSize: CardSize;
  typeFilter: TypeFilter;
  // Selected status filters; empty = all statuses.
  statusFilter: string[];
  // Selected ratings; empty = no rating filter.
  ratingFilter: RatingFilter[];
  // Selected genre groups; empty = no genre filter. Kept when the type changes.
  genreFilter: GenreKey[];
  genreMode: GenreMode;
  // Selected streaming services by id; empty = no filter.
  streamingFilter: number[];
  favoritesOnly: boolean;
  sortField: SortField;
  sortDirection: SortDirection;
  searchQuery: string;
  filtersOpen: boolean;
  // Sections folded or unfolded by hand; the others follow the settings.
  folded: Record<string, boolean>;
  // How far down the library was when it was left.
  scrollTop: number;
  defaultsApplied: boolean;
}

// What makes up the library as the user left it.
const VIEW_KEYS = [
  'typeFilter',
  'statusFilter',
  'ratingFilter',
  'genreFilter',
  'genreMode',
  'streamingFilter',
  'favoritesOnly',
  'sortField',
  'sortDirection',
  'searchQuery',
  'folded',
  'scrollTop',
] as const satisfies readonly (keyof LibraryUiState)[];
export type LibraryViewState = Pick<LibraryUiState, (typeof VIEW_KEYS)[number]>;

export function libraryView(state: LibraryUiState): LibraryViewState {
  return Object.fromEntries(VIEW_KEYS.map((key) => [key, state[key]])) as LibraryViewState;
}

const initialSortField: SortField = 'status';

const initialState: LibraryUiState = {
  cardSize: CARD_SIZE_DEFAULT,
  typeFilter: 'All',
  statusFilter: [],
  ratingFilter: [],
  genreFilter: [],
  genreMode: 'any',
  streamingFilter: [],
  favoritesOnly: false,
  sortField: initialSortField,
  sortDirection: SORT_FIELD_DEFAULT_DIRECTION[initialSortField],
  searchQuery: '',
  filtersOpen: false,
  folded: {},
  scrollTop: 0,
  defaultsApplied: false,
};

// Null when nothing usable is stored, for example after an update changed what a view consists of.
export function parseLibraryView(stored: string | null): LibraryViewState | null {
  try {
    const view = JSON.parse(stored ?? 'null') as LibraryViewState | null;
    const usable =
      view !== null &&
      VIEW_KEYS.every(
        (key) =>
          typeof view[key] === typeof initialState[key] && Array.isArray(view[key]) === Array.isArray(initialState[key]),
      ) &&
      SORT_FIELDS.includes(view.sortField) &&
      TYPE_FILTERS.includes(view.typeFilter);
    return usable ? view : null;
  } catch {
    return null;
  }
}

// Clears every filter and the search; sorting stays.
function clearFilters(state: LibraryUiState) {
  state.typeFilter = 'All';
  state.statusFilter = [];
  state.ratingFilter = [];
  state.genreFilter = [];
  state.genreMode = 'any';
  state.streamingFilter = [];
  state.favoritesOnly = false;
  state.searchQuery = '';
  state.scrollTop = 0;
}

// Folds and scroll position belong to one library.
function forgetPlace(state: LibraryUiState) {
  state.folded = {};
  state.scrollTop = 0;
}

// Library toolbar UI: card size, filters, sort, search, and settings defaults.
const libraryUiSlice = createSlice({
  name: 'libraryUi',
  initialState,
  reducers: {
    restoreLibraryView(state, action: PayloadAction<LibraryViewState>) {
      Object.assign(state, action.payload);
      state.defaultsApplied = true;
    },
    setFolded(state, action: PayloadAction<{ section: string; folded: boolean }>) {
      state.folded[action.payload.section] = action.payload.folded;
    },
    setScrollTop(state, action: PayloadAction<number>) {
      state.scrollTop = action.payload;
    },
    setCardSize(state, action: PayloadAction<CardSize>) {
      state.cardSize = action.payload;
    },
    setTypeFilter(state, action: PayloadAction<TypeFilter>) {
      state.typeFilter = action.payload;
      const allowed = statusesForTypeFilter(action.payload);
      state.statusFilter = state.statusFilter.filter((status) => allowed.includes(status));
      // Games and books are not streamed; the filter would hide all of them.
      if (action.payload === 'Game/DLC' || action.payload === 'Book') state.streamingFilter = [];
    },
    setStatusFilter(state, action: PayloadAction<string[]>) {
      state.statusFilter = action.payload;
    },
    setRatingFilter(state, action: PayloadAction<RatingFilter[]>) {
      state.ratingFilter = action.payload;
    },
    setGenreFilter(state, action: PayloadAction<GenreKey[]>) {
      state.genreFilter = action.payload;
      // The any/all switch is only visible from two genres on, so it must not linger.
      if (action.payload.length < 2) state.genreMode = 'any';
    },
    setGenreMode(state, action: PayloadAction<GenreMode>) {
      state.genreMode = action.payload;
    },
    setStreamingFilter(state, action: PayloadAction<number[]>) {
      state.streamingFilter = action.payload;
    },
    resetFilters: clearFilters,
    setFavoritesOnly(state, action: PayloadAction<boolean>) {
      state.favoritesOnly = action.payload;
    },
    // Shows every entry with these ratings, clearing the other filters (profile chart drill-down).
    showOnlyRating(state, action: PayloadAction<number[]>) {
      clearFilters(state);
      state.ratingFilter = action.payload;
      state.filtersOpen = true;
    },
    // Without planned titles, like the number in the profile chart.
    showOnlyUnrated(state) {
      clearFilters(state);
      state.statusFilter = UNIFIED_STATUS_FILTERS.filter((status) => status !== 'Queue' && status !== 'Wishlist');
      state.ratingFilter = [RATING_FILTER_UNRATED];
      state.filtersOpen = true;
    },
    // Shows every entry with one unified status, clearing the other filters (profile status drill-down).
    showOnlyStatus(state, action: PayloadAction<string>) {
      clearFilters(state);
      state.statusFilter = [action.payload];
      state.filtersOpen = true;
    },
    setSortField(state, action: PayloadAction<SortField>) {
      state.sortField = action.payload;
      state.sortDirection = SORT_FIELD_DEFAULT_DIRECTION[action.payload];
    },
    setSortDirection(state, action: PayloadAction<SortDirection>) {
      state.sortDirection = action.payload;
    },
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
    },
    setFiltersOpen(state, action: PayloadAction<boolean>) {
      state.filtersOpen = action.payload;
    },
    toggleFiltersOpen(state) {
      state.filtersOpen = !state.filtersOpen;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(clearUsername, () => initialState);
    builder.addCase(enterFriendView, forgetPlace);
    builder.addCase(exitFriendView, forgetPlace);

    builder.addMatcher(
      userEndpoints.endpoints.getOwnSettings.matchFulfilled,
      (state, action) => {
        const { default_sort_field, default_card_size, default_type_filter } = action.payload;
        state.cardSize = default_card_size;
        if (state.defaultsApplied) return;

        state.sortField = default_sort_field;
        state.sortDirection = SORT_FIELD_DEFAULT_DIRECTION[default_sort_field];
        state.typeFilter = default_type_filter ?? 'All';
        state.defaultsApplied = true;
      },
    );

    builder.addMatcher(
      userEndpoints.endpoints.updateUserSettings.matchFulfilled,
      (state, action) => {
        const { default_sort_field, default_type_filter } = action.meta.arg.originalArgs;
        // Another order or selection, so the old position means nothing.
        if (default_sort_field !== undefined || default_type_filter !== undefined) state.scrollTop = 0;
        if (action.meta.arg.originalArgs.default_card_size !== undefined) {
          state.cardSize = action.payload.default_card_size;
        }
        if (default_sort_field !== undefined) {
          state.sortField = action.payload.default_sort_field;
          state.sortDirection = SORT_FIELD_DEFAULT_DIRECTION[action.payload.default_sort_field];
        }
        if (default_type_filter !== undefined) {
          state.typeFilter = action.payload.default_type_filter;
          const allowed = statusesForTypeFilter(state.typeFilter);
          state.statusFilter = state.statusFilter.filter((status) => allowed.includes(status));
        }
      },
    );
  },
});

export const {
  restoreLibraryView,
  setFolded,
  setScrollTop,
  setCardSize,
  setTypeFilter,
  setStatusFilter,
  setRatingFilter,
  setGenreFilter,
  setGenreMode,
  setStreamingFilter,
  resetFilters,
  setFavoritesOnly,
  showOnlyRating,
  showOnlyUnrated,
  showOnlyStatus,
  setSortField,
  setSortDirection,
  setSearchQuery,
  setFiltersOpen,
  toggleFiltersOpen,
} = libraryUiSlice.actions;

export default libraryUiSlice.reducer;

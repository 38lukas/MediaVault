import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  RATING_FILTER_UNRATED,
  type CardSize,
  type RatingFilter,
  type SortDirection,
  type SortField,
  type TypeFilter,
} from '@/types/media';
import { CARD_SIZE_DEFAULT, statusesForTypeFilter } from '@/types/media';
import { SORT_FIELD_DEFAULT_DIRECTION } from '@/utils/mediaSort';
import { clearUsername } from './authSlice';
import { userEndpoints } from '../api/userEndpoints';

interface LibraryUiState {
  cardSize: CardSize;
  typeFilter: TypeFilter;
  // Selected status filters; empty = all statuses.
  statusFilter: string[];
  // Selected ratings; empty = no rating filter.
  ratingFilter: RatingFilter[];
  favoritesOnly: boolean;
  sortField: SortField;
  sortDirection: SortDirection;
  searchQuery: string;
  filtersOpen: boolean;
  defaultsApplied: boolean;
}

const initialSortField: SortField = 'status';

const initialState: LibraryUiState = {
  cardSize: CARD_SIZE_DEFAULT,
  typeFilter: 'All',
  statusFilter: [],
  ratingFilter: [],
  favoritesOnly: false,
  sortField: initialSortField,
  sortDirection: SORT_FIELD_DEFAULT_DIRECTION[initialSortField],
  searchQuery: '',
  filtersOpen: false,
  defaultsApplied: false,
};

// Library toolbar UI: card size, filters, sort, search, and settings defaults.
const libraryUiSlice = createSlice({
  name: 'libraryUi',
  initialState,
  reducers: {
    setCardSize(state, action: PayloadAction<CardSize>) {
      state.cardSize = action.payload;
    },
    setTypeFilter(state, action: PayloadAction<TypeFilter>) {
      state.typeFilter = action.payload;
      const allowed = statusesForTypeFilter(action.payload);
      state.statusFilter = state.statusFilter.filter((status) => allowed.includes(status));
    },
    setStatusFilter(state, action: PayloadAction<string[]>) {
      state.statusFilter = action.payload;
    },
    setRatingFilter(state, action: PayloadAction<RatingFilter[]>) {
      state.ratingFilter = action.payload;
    },
    setFavoritesOnly(state, action: PayloadAction<boolean>) {
      state.favoritesOnly = action.payload;
    },
    // Shows every entry with one rating, clearing the other filters (profile chart drill-down).
    showOnlyRating(state, action: PayloadAction<number>) {
      state.ratingFilter = [action.payload];
      state.favoritesOnly = false;
      state.typeFilter = 'All';
      state.statusFilter = [];
      state.searchQuery = '';
      state.filtersOpen = true;
    },
    showOnlyUnrated(state) {
      state.ratingFilter = [RATING_FILTER_UNRATED];
      state.favoritesOnly = false;
      state.typeFilter = 'All';
      state.statusFilter = [];
      state.searchQuery = '';
      state.filtersOpen = true;
    },
    // Shows every entry with one unified status, clearing the other filters (profile status drill-down).
    showOnlyStatus(state, action: PayloadAction<string>) {
      state.statusFilter = [action.payload];
      state.ratingFilter = [];
      state.favoritesOnly = false;
      state.typeFilter = 'All';
      state.searchQuery = '';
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
    builder.addCase(clearUsername, (state) => {
      state.defaultsApplied = false;
      state.statusFilter = [];
      state.ratingFilter = [];
      state.favoritesOnly = false;
      state.searchQuery = '';
      state.filtersOpen = false;
    });

    builder.addMatcher(
      userEndpoints.endpoints.getUserSettings.matchFulfilled,
      (state, action) => {
        if (state.defaultsApplied) return;

        const { default_sort_field, default_card_size, default_type_filter } = action.payload;
        state.sortField = default_sort_field;
        state.sortDirection = SORT_FIELD_DEFAULT_DIRECTION[default_sort_field];
        state.cardSize = default_card_size;
        state.typeFilter = default_type_filter ?? 'All';
        state.defaultsApplied = true;
      },
    );

    builder.addMatcher(
      userEndpoints.endpoints.updateUserSettings.matchFulfilled,
      (state, action) => {
        if (action.meta.arg.originalArgs.default_card_size !== undefined) {
          state.cardSize = action.payload.default_card_size;
        }
        if (action.meta.arg.originalArgs.default_sort_field !== undefined) {
          state.sortField = action.payload.default_sort_field;
          state.sortDirection = SORT_FIELD_DEFAULT_DIRECTION[action.payload.default_sort_field];
        }
        if (action.meta.arg.originalArgs.default_type_filter !== undefined) {
          state.typeFilter = action.payload.default_type_filter;
          const allowed = statusesForTypeFilter(state.typeFilter);
          state.statusFilter = state.statusFilter.filter((status) => allowed.includes(status));
        }
      },
    );
  },
});

export const {
  setCardSize,
  setTypeFilter,
  setStatusFilter,
  setRatingFilter,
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

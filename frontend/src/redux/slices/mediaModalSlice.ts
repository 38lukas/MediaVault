import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  MEDIA_TYPES,
  STATUSES_BY_TYPE,
  countsAsFinished,
  isGameType,
  isMediaType,
  matchesTypeFilter,
  supportsRewatches,
  unifiedStatusLabel,
  type MediaItem,
  type MediaType,
  type OwnSettings,
} from '@/types/media';
import { toDateKey } from '@/utils/calendar';
import { toDateInputValue, toIsoDateOrNull } from '@/utils/date';
import { playtimeAfterLog, sumMinutes } from '@/utils/playtime';
import { entriesEndpoints } from '../api/entriesEndpoints';
import { userEndpoints } from '../api/userEndpoints';
import type { AppDispatch, RootState } from '../store';
import { clearUsername } from './authSlice';
import type {
  IgdbGameLookup,
  OpenLibraryBookLookup,
  TmdbLookup,
  TmdbSeasonLookup,
} from '../api';

export type MediaModalTab = 'overview' | 'details' | 'journal' | 'notes' | 'friends';

// Default empty form for create/edit media dialogs.
export const INITIAL_MEDIA_FORM = {
  title: '',
  mediaType: 'Game' as MediaType,
  status: 'Playing',
  playtimeHours: '',
  playtimeMinutes: '',
  releaseDate: '',
  platforms: [] as string[],
  franchises: [] as string[],
  genres: [] as string[],
  developers: [] as string[],
  publishers: [] as string[],
  directors: [] as string[],
  creators: [] as string[],
  productionCompanies: [] as string[],
  runtime: null as number | null,
  totalRuntime: null as number | null,
  lastAirDate: '',
  numberOfSeasons: null as number | null,
  numberOfEpisodes: null as number | null,
  originalTitle: '',
  // Null = entry covers the whole show.
  seasonNumber: null as number | null,
  seasonName: '',
  authors: [] as string[],
  firstPublishDate: '',
  numberOfPages: null as number | null,
  platformPlayedOn: '',
  externalId: '',
  posterUrl: '',
  startedAt: '',
  finishedAt: '',
  rating: null as number | null,
  playedDates: [] as string[],
  rewatchDates: [] as string[],
  // Games/DLC: minutes played per journal day (YYYY-MM-DD).
  playedMinutes: {} as Record<string, number>,
  // Series/anime: episodes watched per journal day, plus a manual correction of the total.
  watchedEpisodes: {} as Record<string, number>,
  episodesAdjustment: 0,
  rewatchCount: 0,
  isFavorite: false,
  hideSeasonName: false,
  notes: '',
};

export type MediaForm = typeof INITIAL_MEDIA_FORM;

interface MediaModalState {
  isOpen: boolean;
  // Counts openings, so every opening starts with fresh components while closing keeps them as they are.
  openId: number;
  editingItem: MediaItem | null;
  activeTab: MediaModalTab;
  form: MediaForm;
  // The form as it was opened, to notice unsaved changes.
  openedForm: MediaForm;
  // End date filled in by picking a finished status, until the user changes it.
  autoFinish: { day: string; addedToJournal: boolean } | null;
  // The form before the type changed to another kind, so changing back brings its details back.
  beforeTypeChange: { form: MediaForm; status: string } | null;
  // Playtime as opened or typed, with the journal minutes of that moment: later changes to the journal are added
  // to it as one difference, so typing a day's time digit by digit cannot distort the total.
  playtimeBase: { playtime: number | null; logged: number };
  // IGDB / TMDB / Open Library search result picked, and whether its details are still loading.
  lookupSelected: boolean;
  lookupLoading: boolean;
  fetchError: string | null;
}

const initialState: MediaModalState = {
  isOpen: false,
  openId: 0,
  editingItem: null,
  activeTab: 'overview',
  form: INITIAL_MEDIA_FORM,
  openedForm: INITIAL_MEDIA_FORM,
  autoFinish: null,
  beforeTypeChange: null,
  playtimeBase: { playtime: null, logged: 0 },
  lookupSelected: false,
  lookupLoading: false,
  fetchError: null,
};

// IGDB / TMDB / Open Library fields cleared when media type changes or the looked-up title resets.
const METADATA_FIELDS_RESET = {
  releaseDate: '',
  platforms: [],
  franchises: [],
  genres: [],
  developers: [],
  publishers: [],
  directors: [],
  creators: [],
  productionCompanies: [],
  runtime: null,
  totalRuntime: null,
  lastAirDate: '',
  numberOfSeasons: null,
  numberOfEpisodes: null,
  originalTitle: '',
  seasonNumber: null,
  seasonName: '',
  authors: [],
  firstPublishDate: '',
  numberOfPages: null,
  platformPlayedOn: '',
};

// Maps a TMDB lookup (movie or TV shape) onto form fields.
function formFieldsFromTmdb(result: TmdbLookup): Partial<MediaForm> {
  return {
    releaseDate: toIsoDateOrNull(result.release_date ?? result.first_air_date ?? '') ?? '',
    lastAirDate: toIsoDateOrNull(result.last_air_date ?? '') ?? '',
    genres: result.genres,
    franchises: result.collection ? [result.collection] : [],
    directors: result.directors ?? [],
    creators: result.created_by ?? [],
    productionCompanies: result.production_companies,
    runtime: result.runtime ?? null,
    totalRuntime: result.total_runtime ?? null,
    numberOfSeasons: result.number_of_seasons ?? null,
    numberOfEpisodes: result.number_of_episodes ?? null,
    originalTitle: result.original_title ?? '',
  };
}

const isShowType = (type: MediaType) => type === 'Series' || type === 'Anime';

// Adds YYYY-MM-DD keys to playedDates (sorted, unique).
function withPlayedDates(dates: string[], ...keys: Array<string | null | undefined>): string[] {
  const next = new Set(dates);
  for (const key of keys) {
    if (key) next.add(key);
  }
  return [...next].sort();
}

// Keeps start / finish days in the journal list.
function syncMilestoneDates(form: MediaForm) {
  form.playedDates = withPlayedDates(form.playedDates, form.startedAt, form.finishedAt);
}

// Takes a day that is no longer a start / finish date out of the journal, unless it was already logged
// when the entry was opened or carries data of its own. A saved start / finish day always counts as logged,
// so it goes too once it lies outside the corrected dates.
function dropMilestoneDay({ form, openedForm }: MediaModalState, day: string) {
  const wasMilestone = day === openedForm.startedAt || day === openedForm.finishedAt;
  const isOutside =
    (form.startedAt !== '' && day < form.startedAt) || (form.finishedAt !== '' && day > form.finishedAt);
  if (
    day !== form.startedAt &&
    day !== form.finishedAt &&
    (!openedForm.playedDates.includes(day) || (wasMilestone && isOutside)) &&
    !form.rewatchDates.includes(day) &&
    !form.playedMinutes[day] &&
    !form.watchedEpisodes[day]
  ) {
    form.playedDates = form.playedDates.filter((key) => key !== day);
  }
}

// Playtime entered in the form, null while both fields are empty.
export function formPlaytime(form: Pick<MediaForm, 'playtimeHours' | 'playtimeMinutes'>): number | null {
  if (form.playtimeHours === '' && form.playtimeMinutes === '') return null;
  return Number(form.playtimeHours || 0) * 60 + Number(form.playtimeMinutes || 0);
}

function playtimeFields(playtime: number | null | undefined) {
  return {
    playtimeHours: playtime == null ? '' : String(Math.floor(playtime / 60)),
    playtimeMinutes: playtime == null ? '' : String(playtime % 60),
  };
}

function playtimeBaseOf(form: MediaForm): MediaModalState['playtimeBase'] {
  return { playtime: formPlaytime(form), logged: sumMinutes(form.playedMinutes) };
}

// The playtime follows the minutes logged in the journal, unless Steam keeps it.
function syncPlaytime({ form, editingItem, playtimeBase }: MediaModalState) {
  if (editingItem?.playtime_synced) return;
  Object.assign(
    form,
    playtimeFields(playtimeAfterLog(playtimeBase.playtime, playtimeBase.logged, sumMinutes(form.playedMinutes))),
  );
}

// Switches the status. A finished one fills a missing end date with today (fillEnd); leaving it takes that back.
// Going back to an active or planned one also drops an end date entered since the entry was opened.
function applyStatus(state: MediaModalState, status: string, today: string, fillEnd: boolean) {
  const { form, openedForm, autoFinish } = state;
  form.status = status;
  const finished = unifiedStatusLabel(status) === 'Finished';
  if (!finished && autoFinish) {
    form.finishedAt = '';
    if (autoFinish.addedToJournal) dropMilestoneDay(state, autoFinish.day);
    state.autoFinish = null;
  } else if (
    !finished &&
    status !== 'Played' &&
    countsAsFinished(status) &&
    form.finishedAt &&
    form.finishedAt !== openedForm.finishedAt
  ) {
    const entered = form.finishedAt;
    form.finishedAt = openedForm.finishedAt;
    dropMilestoneDay(state, entered);
  } else if (fillEnd && finished && !form.finishedAt && status !== openedForm.status) {
    state.autoFinish = { day: today, addedToJournal: !form.playedDates.includes(today) };
    form.finishedAt = today;
    syncMilestoneDates(form);
  }
}

// Builds a form draft from an existing media entry.
function formFromItem(item: MediaItem): MediaForm {
  const mediaType = isMediaType(item.media_type) ? item.media_type : 'Game';
  const statuses = STATUSES_BY_TYPE[mediaType];
  const startedAt = toDateInputValue(item.started_at);
  const finishedAt = toDateInputValue(item.finished_at);
  return {
    title: item.title,
    mediaType,
    status: statuses.includes(item.status) ? item.status : statuses[0],
    ...playtimeFields(item.playtime),
    releaseDate: item.release_date ?? '',
    platforms: item.platforms ?? [],
    franchises: item.franchises ?? [],
    genres: item.genres ?? [],
    developers: item.developers ?? [],
    publishers: item.publishers ?? [],
    directors: item.directors ?? [],
    creators: item.creators ?? [],
    productionCompanies: item.production_companies ?? [],
    runtime: item.runtime ?? null,
    totalRuntime: item.total_runtime ?? null,
    lastAirDate: item.last_air_date ?? '',
    numberOfSeasons: item.number_of_seasons ?? null,
    numberOfEpisodes: item.number_of_episodes ?? null,
    originalTitle: item.original_title ?? '',
    seasonNumber: item.season_number ?? null,
    seasonName: item.season_name ?? '',
    authors: item.authors ?? [],
    firstPublishDate: item.first_publish_date ?? '',
    numberOfPages: item.number_of_pages ?? null,
    platformPlayedOn: item.platform_played_on ?? '',
    externalId: item.external_id ?? '',
    posterUrl: item.poster_path ?? '',
    startedAt,
    finishedAt,
    rating: item.rating ?? null,
    playedDates: withPlayedDates(item.played_dates ?? [], startedAt, finishedAt),
    rewatchDates: [...(item.rewatch_dates ?? [])].sort(),
    playedMinutes: { ...(item.played_minutes ?? {}) },
    watchedEpisodes: { ...(item.watched_episodes ?? {}) },
    episodesAdjustment: item.episodes_adjustment ?? 0,
    rewatchCount: item.number_of_rewatches ?? 0,
    isFavorite: item.is_favorite ?? false,
    hideSeasonName: item.hide_season_name ?? false,
    notes: item.notes ?? '',
  };
}

// Game/DLC and Series/Anime share their details.
function isSameKind(a: MediaType, b: MediaType): boolean {
  return a === b || (isGameType(a) && isGameType(b)) || (isShowType(a) && isShowType(b));
}

// Form fields that belong to one kind of media and are lost when the type changes to another.
function kindFields(form: MediaForm): Partial<MediaForm> {
  const kept: Partial<MediaForm> = {
    posterUrl: form.posterUrl,
    externalId: form.externalId,
    playtimeHours: form.playtimeHours,
    playtimeMinutes: form.playtimeMinutes,
    playedMinutes: form.playedMinutes,
    watchedEpisodes: form.watchedEpisodes,
    episodesAdjustment: form.episodesAdjustment,
    rewatchCount: form.rewatchCount,
  };
  const details = Object.keys(METADATA_FIELDS_RESET) as (keyof typeof METADATA_FIELDS_RESET)[];
  return Object.assign(kept, Object.fromEntries(details.map((key) => [key, form[key]])));
}

// Prefers the fetched external id unless the user typed a custom one.
function pickExternalId(current: string, fetched: string): string {
  return !current.trim() || /^(manual|igdb|tmdb|openlibrary)_/.test(current) ? fetched : current;
}

// Create/edit media dialog: open state, active tab, and form draft.
const mediaModalSlice = createSlice({
  name: 'mediaModal',
  initialState,
  reducers: {
    createOpened(state, action: PayloadAction<Pick<MediaForm, 'mediaType' | 'status'>>) {
      const form = { ...INITIAL_MEDIA_FORM, ...action.payload };
      return { ...initialState, isOpen: true, openId: state.openId + 1, form, openedForm: form };
    },
    editOpened(state, action: PayloadAction<MediaItem>) {
      const form = formFromItem(action.payload);
      return {
        ...initialState,
        isOpen: true,
        openId: state.openId + 1,
        editingItem: action.payload,
        form,
        openedForm: form,
        playtimeBase: playtimeBaseOf(form),
      };
    },
    closeMediaModal(state) {
      // The rest stays: the dialog is still visible while it fades out.
      state.isOpen = false;
    },
    setMediaModalTab(state, action: PayloadAction<MediaModalTab>) {
      state.activeTab = action.payload;
    },
    patchForm(state, action: PayloadAction<Partial<MediaForm>>) {
      Object.assign(state.form, action.payload);
      if ('finishedAt' in action.payload) state.autoFinish = null;
      if ('playtimeHours' in action.payload || 'playtimeMinutes' in action.payload) {
        state.playtimeBase = playtimeBaseOf(state.form);
      }
      if ('startedAt' in action.payload || 'finishedAt' in action.payload) {
        syncMilestoneDates(state.form);
      }
    },
    setStatus: {
      reducer(state, action: PayloadAction<{ status: string; today: string; fillEnd: boolean }>) {
        applyStatus(state, action.payload.status, action.payload.today, action.payload.fillEnd);
      },
      // fillEnd: the user's setting to fill in the end date of a finished title.
      prepare: (status: string, fillEnd: boolean) => ({
        payload: { status, today: toDateKey(new Date()), fillEnd },
      }),
    },
    // Start / finish day from a date field. The day it replaces leaves the journal again.
    setMilestone(
      state,
      action: PayloadAction<{ field: 'startedAt' | 'finishedAt'; value: string }>,
    ) {
      const { field, value } = action.payload;
      const { form } = state;
      const previous = form[field];
      form[field] = value;
      if (field === 'finishedAt') state.autoFinish = null;
      if (previous) dropMilestoneDay(state, previous);
      syncMilestoneDates(form);
    },
    setMediaType(state, action: PayloadAction<MediaType>) {
      const type = action.payload;
      const form = state.form;
      const statuses = STATUSES_BY_TYPE[type];
      const sameKind = isSameKind(type, form.mediaType);
      const previousStatus = form.status;
      if (type !== form.mediaType) {
        if (!sameKind) {
          state.beforeTypeChange ??= { form: { ...form }, status: form.status };
          Object.assign(form, METADATA_FIELDS_RESET);
          form.externalId = form.externalId.replace(/^(tmdb_tv_\d+)_s\d+$/, '$1');
        }
        state.lookupSelected = false;
        state.lookupLoading = false;
      }
      if (!isGameType(type)) {
        form.playtimeHours = '';
        form.playtimeMinutes = '';
        form.playedMinutes = {};
      }
      if (!isShowType(type)) {
        form.watchedEpisodes = {};
        form.episodesAdjustment = 0;
      }
      if (!supportsRewatches(type)) form.rewatchCount = 0;
      if (!statuses.includes(form.status)) {
        const label = unifiedStatusLabel(form.status);
        const match = statuses.find((status) => unifiedStatusLabel(status) === label);
        // Without a match it is the first status, always an active one, so no end date is filled in here.
        if (match) form.status = match;
        else applyStatus(state, statuses[0], '', false);
      }
      form.mediaType = type;
      state.playtimeBase = playtimeBaseOf(form);

      const before = state.beforeTypeChange;
      if (!before || sameKind) return;
      const statusUntouched = before.status === previousStatus || before.form.status === previousStatus;
      if (form.title !== before.form.title) {
        // Another title was entered meanwhile; the old details do not belong to it.
        state.beforeTypeChange = null;
      } else if (isSameKind(type, before.form.mediaType)) {
        Object.assign(form, kindFields(before.form));
        state.playtimeBase = playtimeBaseOf(form);
        if (statusUntouched && statuses.includes(before.form.status)) {
          form.status = before.form.status;
          form.finishedAt ||= before.form.finishedAt;
          syncMilestoneDates(form);
        }
        state.beforeTypeChange = null;
      } else if (statusUntouched) {
        before.status = form.status;
      }
    },
    setFetchError(state, action: PayloadAction<string | null>) {
      state.fetchError = action.payload;
    },
    lookupTitleChanged(state, action: PayloadAction<{ title: string; hadSelection: boolean }>) {
      const { title, hadSelection } = action.payload;
      const form = state.form;
      state.lookupSelected = false;
      state.lookupLoading = false;
      state.fetchError = null;
      if (hadSelection) {
        form.posterUrl = '';
        if (/^(igdb|tmdb|openlibrary)_/.test(form.externalId)) form.externalId = '';
        // Only drop fetched details; hand-typed ones survive editing the title.
        Object.assign(form, METADATA_FIELDS_RESET);
      }
      form.title = title;
    },
    lookupSelectionChanged(
      state,
      action: PayloadAction<{ name: string | null; loading: boolean }>,
    ) {
      const { name, loading } = action.payload;
      state.lookupSelected = name != null;
      state.lookupLoading = loading;
      if (name != null) state.form.title = name;
    },
    igdbGameLoaded(state, action: PayloadAction<IgdbGameLookup>) {
      const result = action.payload;
      Object.assign(state.form, {
        title: result.name,
        posterUrl: result.poster_path ?? '',
        releaseDate:
          result.first_release_date == null
            ? ''
            : new Date(result.first_release_date * 1000).toISOString(),
        platforms: result.platforms,
        franchises: result.franchises,
        genres: result.genres,
        developers: result.developers,
        publishers: result.publishers,
        externalId: pickExternalId(state.form.externalId, result.external_id),
      });
    },
    tmdbTitleLoaded(state, action: PayloadAction<TmdbLookup>) {
      const result = action.payload;
      Object.assign(state.form, METADATA_FIELDS_RESET, formFieldsFromTmdb(result), {
        title: result.name,
        posterUrl: result.poster_path ?? '',
        externalId: pickExternalId(state.form.externalId, result.external_id),
      });
    },
    // Applies show-wide TMDB data, then the picked season's overrides (null = whole show).
    tmdbSeasonSelected(
      state,
      action: PayloadAction<{ show: TmdbLookup; season: TmdbSeasonLookup | null }>,
    ) {
      const { show, season } = action.payload;
      Object.assign(state.form, METADATA_FIELDS_RESET, formFieldsFromTmdb(show), {
        title: show.name,
        posterUrl: show.poster_path ?? '',
        externalId: show.external_id,
      });
      if (!season) return;
      Object.assign(state.form, {
        seasonNumber: season.season_number,
        seasonName: season.name,
        posterUrl: season.poster_path ?? show.poster_path ?? '',
        externalId: season.external_id,
        releaseDate: toIsoDateOrNull(season.air_date ?? '') ?? '',
        lastAirDate: toIsoDateOrNull(season.last_air_date ?? '') ?? '',
        numberOfEpisodes: season.episode_count,
        totalRuntime: season.total_runtime,
      });
    },
    openLibraryBookLoaded(state, action: PayloadAction<OpenLibraryBookLookup>) {
      const result = action.payload;
      Object.assign(state.form, METADATA_FIELDS_RESET, {
        title: result.name,
        posterUrl: result.poster_path ?? '',
        authors: result.author_name,
        firstPublishDate: result.first_publish_date ?? '',
        numberOfPages: result.number_of_pages ?? null,
        genres: result.subjects,
        publishers: result.publishers,
        franchises: result.series,
        externalId: pickExternalId(state.form.externalId, result.external_id),
      });
    },
    togglePlayedDate(state, action: PayloadAction<string>) {
      const key = action.payload;
      const dates = state.form.playedDates;
      const index = dates.indexOf(key);
      if (index >= 0) {
        dates.splice(index, 1);
        state.form.rewatchDates = state.form.rewatchDates.filter((day) => day !== key);
        delete state.form.playedMinutes[key];
        delete state.form.watchedEpisodes[key];
        syncPlaytime(state);
      } else {
        dates.push(key);
        dates.sort();
      }
    },
    setPlayedMinutes(state, action: PayloadAction<{ key: string; minutes: number | null }>) {
      const { key, minutes } = action.payload;
      if (minutes) state.form.playedMinutes[key] = minutes;
      else delete state.form.playedMinutes[key];
      if (minutes) state.form.playedDates = withPlayedDates(state.form.playedDates, key);
      syncPlaytime(state);
    },
    setWatchedEpisodes(state, action: PayloadAction<{ key: string; episodes: number }>) {
      const { key, episodes } = action.payload;
      if (episodes) state.form.watchedEpisodes[key] = episodes;
      else delete state.form.watchedEpisodes[key];
      if (episodes) state.form.playedDates = withPlayedDates(state.form.playedDates, key);
    },
    toggleRewatchDate(state, action: PayloadAction<string>) {
      const key = action.payload;
      const dates = state.form.rewatchDates;
      const index = dates.indexOf(key);
      if (index >= 0) {
        dates.splice(index, 1);
      } else {
        if (!state.form.playedDates.includes(key)) {
          state.form.playedDates = withPlayedDates(state.form.playedDates, key);
        }
        dates.push(key);
        dates.sort();
      }
    },
  },
  extraReducers: (builder) => {
    builder.addCase(clearUsername, () => initialState);
  },
});

export const {
  closeMediaModal,
  setMediaModalTab,
  patchForm,
  setStatus,
  setMilestone,
  setMediaType,
  setFetchError,
  lookupTitleChanged,
  lookupSelectionChanged,
  igdbGameLoaded,
  tmdbTitleLoaded,
  tmdbSeasonSelected,
  openLibraryBookLoaded,
  togglePlayedDate,
  setPlayedMinutes,
  setWatchedEpisodes,
  toggleRewatchDate,
} = mediaModalSlice.actions;

const { createOpened, editOpened } = mediaModalSlice.actions;

// The media types offered for new entries: all but those the user switched off.
export function offeredMediaTypes(hidden: OwnSettings['hidden_media_types']): MediaType[] {
  return MEDIA_TYPES.filter((type) => !hidden?.some((filter) => matchesTypeFilter(type, filter)));
}

// Opens the dialog for a new entry, with the type and status the user's settings ask for.
export const openCreateMediaModal = () => (dispatch: AppDispatch, getState: () => RootState) => {
  const { data: settings } = userEndpoints.endpoints.getOwnSettings.select()(getState());
  const mediaType = offeredMediaTypes(settings?.hidden_media_types ?? null)[0] ?? 'Game';
  const wanted = settings?.new_entry_status === 'planned' ? 'Queue' : 'Active';
  const statuses = STATUSES_BY_TYPE[mediaType];
  const status = statuses.find((option) => unifiedStatusLabel(option) === wanted) ?? statuses[0];
  dispatch(createOpened({ mediaType, status }));
};

// Opens an entry. Lists and the profile hold copies that are reloaded a moment after a save, so the library's
// version is used when it is as new.
export const openEditMediaModal = (item: MediaItem) => (dispatch: AppDispatch, getState: () => RootState) => {
  const { data } = entriesEndpoints.endpoints.getMediaEntries.select()(getState());
  const saved = data?.find((entry) => entry.id === item.id);
  dispatch(editOpened(saved && (saved.updated_at ?? '') >= (item.updated_at ?? '') ? saved : item));
};

export default mediaModalSlice.reducer;

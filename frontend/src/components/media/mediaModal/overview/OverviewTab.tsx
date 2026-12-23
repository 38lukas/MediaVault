'use client';

import { useCallback, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  AddIcon,
  EditOutlinedIcon,
  FavoriteBorderIcon,
  FavoriteIcon,
  KeyboardArrowDownIcon,
  KeyboardArrowUpIcon,
  RemoveIcon,
} from '@/lib/icons';
import {
  Box,
  FormControl,
  IconButton,
  MenuItem,
  OutlinedInput,
  Select,
  InputLabel,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { StarRating } from '@/components/common/StarRating';
import { palette } from '@/lib/palette';
import { MEDIA_TYPES, STATUSES_BY_TYPE, isGameType, supportsRewatches } from '@/types/media';
import { toDbRating } from '@/utils/rating';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import type { TmdbMediaType } from '@/redux/api';
import {
  igdbGameLoaded,
  lookupSelectionChanged,
  lookupTitleChanged,
  openLibraryBookLoaded,
  patchForm,
  setFetchError,
  setMediaModalTab,
  setMediaType,
  setMilestone,
  tmdbTitleLoaded,
} from '@/redux/slices/mediaModalSlice';
import {
  getCoverProvider,
  parseTmdbShowId,
  sanitizeIntegerInput,
} from '../constants';
import { coverFetchErrorMessage } from '../coverFetchError';
import { useT } from '@/i18n';
import { mediaTypeLabel } from '@/i18n/labels';
import { DateField } from './DateField';
import { FieldAction, fieldActionPaddingSx } from './FieldAction';
import { OptionSelect } from './OptionSelect';
import { IgdbGameSearch } from './IgdbGameSearch';
import { OpenLibraryBookSearch } from './OpenLibraryBookSearch';
import { TmdbSeasonSelect } from './TmdbSeasonSelect';
import { TmdbTitleSearch } from './TmdbTitleSearch';

const blockNonIntegerKeys = (event: KeyboardEvent) => {
  if (['e', 'E', '+', '-', '.', ','].includes(event.key)) event.preventDefault();
};

// Two equal columns that collapse to one on narrow screens; every row shares this grid.
const rowSx = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
  gap: 2,
  alignItems: 'start',
};

// Small caption above a control, same spacing everywhere in the tab.
function FieldLabel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography
        variant="caption"
        sx={{ color: 'text.secondary', mb: 1, display: 'block', fontWeight: 600 }}
      >
        {label}
      </Typography>
      {children}
    </Box>
  );
}

// Editable core fields of a media entry in the modal overview tab.
export function OverviewTab() {
  const dispatch = useAppDispatch();
  const t = useT();
  const open = useAppSelector((state) => state.mediaModal.isOpen);
  const item = useAppSelector((state) => state.mediaModal.editingItem);
  const form = useAppSelector((state) => state.mediaModal.form);
  const supportsPlaytime = isGameType(form.mediaType);
  const showRewatches = supportsRewatches(form.mediaType);
  const provider = getCoverProvider(form.mediaType);
  const searchKey = `${open}:${item?.id ?? 'new'}:${form.mediaType}`;
  const isTv = form.mediaType === 'Series' || form.mediaType === 'Anime';
  const tmdbShowId = isTv ? parseTmdbShowId(form.externalId) : null;
  // Episodes from the journal plus the manual correction, kept between 0 and the episode count.
  const journalEpisodes = Object.values(form.watchedEpisodes).reduce((sum, n) => sum + n, 0);
  const episodeLimit = form.numberOfEpisodes ?? Infinity;
  const watched = Math.min(episodeLimit, Math.max(0, journalEpisodes + form.episodesAdjustment));
  // Steps from the shown value, so an arrow always has a visible effect; journal days stay untouched.
  const stepEpisodes = (step: number) =>
    dispatch(patchForm({ episodesAdjustment: watched + step - journalEpisodes }));

  // Saving from another tab: bring the field with the invalid date into view.
  const showOverview = () => dispatch(setMediaModalTab('overview'));

  const handleIgdbSearchError = useCallback(
    (err: unknown) => dispatch(setFetchError(coverFetchErrorMessage(err, 'IGDB', t))),
    [dispatch, t],
  );
  const handleTmdbSearchError = useCallback(
    (err: unknown) => dispatch(setFetchError(coverFetchErrorMessage(err, 'TMDB', t))),
    [dispatch, t],
  );
  const handleOpenLibrarySearchError = useCallback(
    (err: unknown) => dispatch(setFetchError(coverFetchErrorMessage(err, 'Open Library', t))),
    [dispatch, t],
  );
  // Rename mode: the title becomes a plain text field, so editing it neither searches nor clears
  // cover, details or ids. Keyed by searchKey so it resets whenever the modal or media type changes.
  const [renameKey, setRenameKey] = useState<string | null>(null);
  const [resumeSkip, setResumeSkip] = useState<{ key: string; title: string } | null>(null);
  const renaming = renameKey === searchKey;
  const toggleRename = () => {
    if (renaming) {
      // Back to search: don't auto-search for the name we just typed; only searching on further edits.
      setResumeSkip({ key: searchKey, title: form.title });
      setRenameKey(null);
    } else {
      setRenameKey(searchKey);
    }
  };
  const skipTitle = (fallback: string | undefined) =>
    resumeSkip?.key === searchKey ? resumeSkip.title : fallback;
  const renameButton = (
    <FieldAction>
    <IconButton
      size="small"
      edge="end"
      aria-label={renaming ? t('modal.renameOnlyAria') : t('modal.renameWithoutSearch')}
      aria-pressed={renaming}
      title={renaming ? t('modal.renameOnlyTitle') : t('modal.renameWithoutSearch')}
      onClick={toggleRename}
      sx={{ color: renaming ? palette.primary : 'text.secondary' }}
    >
      <EditOutlinedIcon fontSize="small" />
    </IconButton>
    </FieldAction>
  );
  const titleFieldSx = fieldActionPaddingSx;
  const handleTitleChange = (title: string, hadSelection: boolean) =>
    dispatch(lookupTitleChanged({ title, hadSelection }));
  const handleSelectionChange = (result: { name: string } | null, loading: boolean) =>
    dispatch(lookupSelectionChanged({ name: result?.name ?? null, loading }));

  return (
    <Stack spacing={2.25}>
      {renaming ? (
        <TextField
          label={t('modal.title')}
          required
          size="small"
          fullWidth
          autoFocus
          value={form.title}
          onChange={(e) => dispatch(patchForm({ title: e.target.value }))}
          sx={fieldActionPaddingSx}
          slotProps={{ input: { endAdornment: renameButton } }}
        />
      ) : provider === 'IGDB' ? (
        <IgdbGameSearch
          key={searchKey}
          open={open}
          title={form.title}
          skipSearchForTitle={skipTitle(item && isGameType(item.media_type) ? item.title : undefined)}
          fieldSx={titleFieldSx}
          onTitleChange={handleTitleChange}
          onSelectionChange={handleSelectionChange}
          onGameLoaded={(game) => dispatch(igdbGameLoaded(game))}
          onError={handleIgdbSearchError}
          titleAction={renameButton}
        />
      ) : provider === 'TMDB' ? (
        <TmdbTitleSearch
          key={searchKey}
          open={open}
          title={form.title}
          mediaType={form.mediaType as TmdbMediaType}
          skipSearchForTitle={skipTitle(item?.media_type === form.mediaType ? item.title : undefined)}
          fieldSx={titleFieldSx}
          onTitleChange={handleTitleChange}
          onSelectionChange={handleSelectionChange}
          onTitleLoaded={(result) => dispatch(tmdbTitleLoaded(result))}
          onError={handleTmdbSearchError}
          titleAction={renameButton}
        />
      ) : (
        <OpenLibraryBookSearch
          key={searchKey}
          open={open}
          title={form.title}
          skipSearchForTitle={skipTitle(item?.media_type === form.mediaType ? item.title : undefined)}
          fieldSx={titleFieldSx}
          onTitleChange={handleTitleChange}
          onSelectionChange={handleSelectionChange}
          onBookLoaded={(book) => dispatch(openLibraryBookLoaded(book))}
          onError={handleOpenLibrarySearchError}
          titleAction={renameButton}
        />
      )}

      {isTv && (
        <TmdbSeasonSelect
          key={`${searchKey}:${tmdbShowId ?? 'none'}`}
          showId={tmdbShowId}
          mediaType={form.mediaType as TmdbMediaType}
          onError={handleTmdbSearchError}
        />
      )}

      <Box sx={rowSx}>
        <OptionSelect
          label={t('modal.mediaType')}
          options={MEDIA_TYPES}
          getOptionLabel={(type) => mediaTypeLabel(t, type)}
          value={form.mediaType}
          onChange={(type) => dispatch(setMediaType(type))}
        />
        <OptionSelect
          label={t('modal.status')}
          options={STATUSES_BY_TYPE[form.mediaType]}
          value={form.status}
          onChange={(status) => dispatch(patchForm({ status }))}
          statusOptions
        />
      </Box>

      {supportsPlaytime && (
        <Box sx={rowSx}>
          <Stack direction="row" spacing={1} useFlexGap>
            <TextField
              label={t('modal.playtimeHours')}
              size="small"
              fullWidth
              value={form.playtimeHours}
              onKeyDown={blockNonIntegerKeys}
              onChange={(e) =>
                dispatch(patchForm({ playtimeHours: sanitizeIntegerInput(e.target.value).slice(0, 5) }))
              }
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { inputMode: 'numeric', pattern: '[0-9]*' },
              }}
            />
            <TextField
              label={t('modal.playtimeMinutes')}
              size="small"
              fullWidth
              value={form.playtimeMinutes}
              onKeyDown={blockNonIntegerKeys}
              onChange={(e) =>
                dispatch(patchForm({ playtimeMinutes: sanitizeIntegerInput(e.target.value).slice(0, 5) }))
              }
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { inputMode: 'numeric', pattern: '[0-9]*' },
              }}
            />
          </Stack>
          <FormControl fullWidth disabled={form.platforms.length === 0}>
            <InputLabel id="played-on-label" shrink>
              {t('modal.playedOn')}
            </InputLabel>
            <Select
              labelId="played-on-label"
              input={<OutlinedInput label={t('modal.playedOn')} notched />}
              value={form.platformPlayedOn}
              displayEmpty
              onChange={(e) => dispatch(patchForm({ platformPlayedOn: e.target.value }))}
            >
              <MenuItem value="">
                <em>{form.platforms.length ? t('modal.notSelected') : t('modal.noPlatforms')}</em>
              </MenuItem>
              {form.platforms.map((platform) => (
                <MenuItem key={platform} value={platform}>
                  {platform}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      )}

      <Box sx={rowSx}>
        <FieldLabel label={t('modal.rating')}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <StarRating
              value={form.rating}
              onChange={(stars) => dispatch(patchForm({ rating: toDbRating(stars) }))}
            />
            <IconButton
              aria-label={form.isFavorite ? t('modal.removeFavorite') : t('modal.markFavorite')}
              aria-pressed={form.isFavorite}
              title={form.isFavorite ? t('modal.favorite') : t('modal.markFavorite')}
              onClick={() => dispatch(patchForm({ isFavorite: !form.isFavorite }))}
              sx={{ p: { xs: 1, sm: 0.5 }, color: form.isFavorite ? palette.primary : 'grey.600' }}
            >
              {form.isFavorite ? (
                <FavoriteIcon sx={{ fontSize: '1.6rem' }} />
              ) : (
                <FavoriteBorderIcon sx={{ fontSize: '1.6rem' }} />
              )}
            </IconButton>
          </Stack>
        </FieldLabel>
        {showRewatches && (
          <FieldLabel label={supportsPlaytime ? t('modal.replays') : t('modal.rewatches')}>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
              <IconButton
                size="small"
                aria-label={supportsPlaytime ? t('modal.decreaseReplays') : t('modal.decreaseRewatches')}
                disabled={form.rewatchCount <= 0}
                onClick={() => dispatch(patchForm({ rewatchCount: Math.max(0, form.rewatchCount - 1) }))}
                sx={{ border: `1px solid ${palette.borderMuted}`, borderRadius: 2, width: { xs: 40, sm: 'auto' }, height: { xs: 40, sm: 'auto' } }}
              >
                <RemoveIcon fontSize="small" />
              </IconButton>
              <Typography
                sx={{ minWidth: 28, textAlign: 'center', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
              >
                {form.rewatchCount}
              </Typography>
              <IconButton
                size="small"
                aria-label={supportsPlaytime ? t('modal.increaseReplays') : t('modal.increaseRewatches')}
                onClick={() => dispatch(patchForm({ rewatchCount: form.rewatchCount + 1 }))}
                sx={{ border: `1px solid ${palette.borderMuted}`, borderRadius: 2, width: { xs: 40, sm: 'auto' }, height: { xs: 40, sm: 'auto' } }}
              >
                <AddIcon fontSize="small" />
              </IconButton>
            </Stack>
          </FieldLabel>
        )}
      </Box>

      <Box
        sx={isTv ? { ...rowSx, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' } } : rowSx}
      >
        <DateField
          label={t('modal.startedAt')}
          value={form.startedAt}
          onChange={(value) => dispatch(setMilestone({ field: 'startedAt', value }))}
          onInvalid={showOverview}
        />
        <DateField
          label={t('modal.finishedAt')}
          value={form.finishedAt}
          onChange={(value) => dispatch(setMilestone({ field: 'finishedAt', value }))}
          onInvalid={showOverview}
        />
        {isTv && (
          <TextField
            label={t('details.episodesWatched')}
            size="small"
            fullWidth
            value={
              form.numberOfEpisodes != null
                ? t('details.episodesProgress', { watched, total: form.numberOfEpisodes })
                : t('details.episodesCount', { watched })
            }
            slotProps={{
              inputLabel: { shrink: true },
              input: {
                readOnly: true,
                sx: { pr: 0.75 },
                // Stacked like a number spinner so both arrows fit the small field height.
                endAdornment: (
                  <Stack direction={{ xs: 'row-reverse', sm: 'column' }}>
                    <IconButton
                      aria-label={t('details.episodesMore')}
                      onClick={() => stepEpisodes(1)}
                      disabled={watched >= episodeLimit}
                      sx={{ p: 0, width: { xs: 40, sm: 'auto' }, height: { xs: 40, sm: 'auto' } }}
                    >
                      <KeyboardArrowUpIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                    <IconButton
                      aria-label={t('details.episodesLess')}
                      onClick={() => stepEpisodes(-1)}
                      disabled={watched <= 0}
                      sx={{ p: 0, width: { xs: 40, sm: 'auto' }, height: { xs: 40, sm: 'auto' } }}
                    >
                      <KeyboardArrowDownIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                  </Stack>
                ),
              },
            }}
          />
        )}
      </Box>
    </Stack>
  );
}

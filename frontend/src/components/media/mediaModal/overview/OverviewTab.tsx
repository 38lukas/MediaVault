'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Box, Button, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { Select } from '@/components/common/Select';
import { EditOutlinedIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import {
  STATUSES_BY_TYPE,
  countsAsFinished,
  isGameType,
  supportsRewatches,
  unifiedStatusLabel,
} from '@/types/media';
import { getStatusColor } from '@/utils/mediaStatus';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { useGetMediaEntriesQuery, type TmdbMediaType } from '@/redux/api';
import {
  igdbGameLoaded,
  lookupSelectionChanged,
  lookupTitleChanged,
  offeredMediaTypes,
  openEditMediaModal,
  openLibraryBookLoaded,
  patchForm,
  setFetchError,
  setMediaModalTab,
  setMediaType,
  setMilestone,
  setStatus,
  tmdbTitleLoaded,
} from '@/redux/slices/mediaModalSlice';
import {
  episodeProgress,
  getCoverProvider,
  parseTmdbShowId,
  sanitizeIntegerInput,
  skipToMinutes,
} from '../constants';
import { coverFetchErrorMessage } from '../coverFetchError';
import { useT } from '@/i18n';
import { mediaTypeLabel, statusLabel } from '@/i18n/labels';
import { Unfold } from '@/components/common/Unfold';
import { useOwnSettings } from '@/lib/useOwnSettings';
import { ChipPicker } from './ChipPicker';
import { COMPACT_HEIGHT, bareInputSx, compactFieldSx } from './compactField';
import { isoToDisplay } from './dateDraft';
import { DateRangeField } from './DateRangeField';
import { EntryLists } from './EntryLists';
import { FieldAction, fieldActionPaddingSx } from './FieldAction';
import { RatingRow } from './RatingRow';
import { Stepper } from './Stepper';
import { StreamingServices } from './StreamingServices';
import { NextSeasonButton } from './NextSeasonButton';
import { IgdbGameSearch } from './IgdbGameSearch';
import { OpenLibraryBookSearch } from './OpenLibraryBookSearch';
import { TmdbSeasonSelect } from './TmdbSeasonSelect';
import { TmdbTitleSearch } from './TmdbTitleSearch';

const TYPE_SELECTED_COLORS = { bg: palette.borderMuted, border: palette.primary, color: palette.primary };

// Small caption above a control, same spacing everywhere in the tab.
function FieldLabel({ label, grow, children }: { label: string; grow?: boolean; children: ReactNode }) {
  return (
    <Box sx={{ minWidth: 0, flex: grow ? { xs: '1 1 150px', sm: 'none' } : 'none' }}>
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

// Editable core fields of a media entry in the modal overview tab. cover: shown beside the title on phones.
export function OverviewTab({ cover }: { cover?: ReactNode }) {
  const dispatch = useAppDispatch();
  const t = useT();
  const open = useAppSelector((state) => state.mediaModal.isOpen);
  const openId = useAppSelector((state) => state.mediaModal.openId);
  const item = useAppSelector((state) => state.mediaModal.editingItem);
  const form = useAppSelector((state) => state.mediaModal.form);
  const openedForm = useAppSelector((state) => state.mediaModal.openedForm);
  const lookupSelected = useAppSelector((state) => state.mediaModal.lookupSelected);
  const readOnly = useAppSelector((state) => Boolean(state.auth.viewingAs));
  const isNew = !item && !readOnly;
  const { hidden_media_types: hiddenTypes, fill_end_date: fillEndDate } = useOwnSettings();
  const offeredTypes = offeredMediaTypes(hiddenTypes);
  // A new entry for a title that is already there.
  const { duplicate } = useGetMediaEntriesQuery(undefined, {
    skip: !isNew,
    selectFromResult: ({ data }) => ({
      duplicate: form.externalId ? data?.find((entry) => entry.external_id === form.externalId) : undefined,
    }),
  });
  // A new entry starts in the title field; on touch devices that would open the keyboard over the form.
  const titleRef = useRef<HTMLDivElement>(null);
  const startsEmpty = isNew && form.title === '';
  useEffect(() => {
    if (startsEmpty && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      titleRef.current?.querySelector('input')?.focus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId]);
  const isGame = isGameType(form.mediaType);
  const provider = getCoverProvider(form.mediaType);
  const searchKey = `${openId}:${form.mediaType}`;
  const isTv = form.mediaType === 'Series' || form.mediaType === 'Anime';
  const tmdbShowId = isTv ? parseTmdbShowId(form.externalId) : null;
  const { journal: journalEpisodes, limit: episodeLimit, complete, watched } = episodeProgress(form);
  // Corrects the total to the shown value plus the step; journal days stay untouched.
  const setWatched = (episodes: number) =>
    dispatch(patchForm({ episodesAdjustment: episodes - journalEpisodes }));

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

  const titleField = renaming ? (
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
      // A prefilled next season already has its show, so its title must not start a search.
      skipSearchForTitle={skipTitle(
        item?.media_type === form.mediaType ? item.title : lookupSelected ? form.title : undefined,
      )}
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
  );

  // Status decides which fields matter; one that already holds a value stays visible (openedForm keeps
  // it in place while it is being cleared).
  const statusGroup = unifiedStatusLabel(form.status);
  const isDone = statusGroup === 'Finished' || statusGroup === 'Played';
  const isStopped = !countsAsFinished(form.status);
  const isStarted = isDone || isStopped || statusGroup === 'Active';
  const seenOnce = form.mediaType === 'Movie' && isDone;
  const showStart = readOnly
    ? Boolean(form.startedAt)
    : (isStarted && !seenOnce) || Boolean(form.startedAt || openedForm.startedAt);
  const showEnd = readOnly
    ? Boolean(form.finishedAt)
    : isDone || (!isStopped && Boolean(form.finishedAt || openedForm.finishedAt));
  const showPlaytime =
    isGame &&
    (isStarted ||
      [form, openedForm].some((values) => values.playtimeHours !== '' || values.playtimeMinutes !== ''));
  const platformOptions =
    form.platformPlayedOn && !form.platforms.includes(form.platformPlayedOn)
      ? [...form.platforms, form.platformPlayedOn]
      : form.platforms;
  const showPlatform =
    isGame && platformOptions.length > 0 && (isStarted || Boolean(form.platformPlayedOn || openedForm.platformPlayedOn));
  const showProgress = isTv && (isStarted || watched > 0);
  const showRewatches =
    supportsRewatches(form.mediaType) && (isDone || form.rewatchCount > 0 || openedForm.rewatchCount > 0);
  const lastLogged = isStopped ? form.playedDates.at(-1) : undefined;

  const statusPicker = (
    <ChipPicker
      label={t('modal.status')}
      options={readOnly ? [form.status] : STATUSES_BY_TYPE[form.mediaType]}
      value={form.status}
      onChange={(status) => dispatch(setStatus(status, fillEndDate))}
      getSelectedColors={getStatusColor}
      getOptionLabel={(status) => statusLabel(t, status)}
      glow
    />
  );

  return (
    <Stack spacing={2.25}>
      {isNew && offeredTypes.length > 1 && (
        <ChipPicker
          label={t('modal.mediaType')}
          hideLabel
          options={offeredTypes}
          value={form.mediaType}
          onChange={(type) => dispatch(setMediaType(type))}
          getSelectedColors={() => TYPE_SELECTED_COLORS}
          getOptionLabel={(type) => mediaTypeLabel(t, type)}
        />
      )}

      {/* Phones: title, season and rating beside the small cover, the status over the full width below. */}
      {(cover || !readOnly) && (
        <Box sx={{ display: 'flex', gap: 1.75 }}>
          {cover}
          <Stack
            ref={titleRef}
            spacing={1}
            sx={{ flex: 1, minWidth: 0, pt: readOnly ? 0 : 0.75, mt: readOnly ? 0 : -0.75, ...(cover && { justifyContent: 'space-between' }) }}
          >
            {readOnly ? (
              statusPicker
            ) : (
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={cover ? 1.25 : 1}>
                <Box sx={{ flex: 1, minWidth: 0 }}>{titleField}</Box>
                {isTv && (
                  <TmdbSeasonSelect
                    key={`${searchKey}:${tmdbShowId ?? 'none'}`}
                    showId={tmdbShowId}
                    mediaType={form.mediaType as TmdbMediaType}
                    onError={handleTmdbSearchError}
                  />
                )}
              </Stack>
            )}
            {cover && <RatingRow />}
          </Stack>
        </Box>
      )}

      {isNew && (
        <Unfold open={Boolean(duplicate)}>
          {duplicate && (
            <Box role="status" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="body2" color="textSecondary">
                {t('modal.duplicate')}
              </Typography>
              <Button size="small" onClick={() => dispatch(openEditMediaModal(duplicate))}>
                {t('modal.duplicateOpen')}
              </Button>
            </Box>
          )}
        </Unfold>
      )}

      {!(cover && readOnly) && statusPicker}

      {(showStart || showEnd) && (
        <FieldLabel
          label={
            showStart && showEnd
              ? t('modal.period')
              : showStart
                ? t('modal.started')
                : seenOnce
                  ? t('modal.watchedOn')
                  : t('modal.finished')
          }
        >
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1.5, rowGap: 1 }}>
            <DateRangeField
              start={
                showStart
                  ? {
                      label: t('modal.started'),
                      placeholder: t('modal.start'),
                      value: form.startedAt,
                      onChange: (value) => dispatch(setMilestone({ field: 'startedAt', value })),
                    }
                  : undefined
              }
              end={
                showEnd
                  ? {
                      label: seenOnce ? t('modal.watchedOn') : t('modal.finished'),
                      placeholder: seenOnce ? t('common.noDate') : t('modal.end'),
                      value: form.finishedAt,
                      onChange: (value) => dispatch(setMilestone({ field: 'finishedAt', value })),
                    }
                  : undefined
              }
              wanted={isDone ? 'end' : 'start'}
              readOnly={readOnly}
              onInvalid={showOverview}
            />
            {lastLogged && (
              <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.8125rem' }}>
                {t(isGame ? 'modal.lastPlayed' : form.mediaType === 'Book' ? 'modal.lastRead' : 'modal.lastWatched', {
                  date: isoToDisplay(lastLogged),
                })}
              </Typography>
            )}
          </Box>
          {isStopped && !readOnly && form.finishedAt && (
            <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.8125rem', mt: 1 }}>
              {t('modal.endDropped', { date: isoToDisplay(form.finishedAt) })}
            </Typography>
          )}
        </FieldLabel>
      )}

      {(showPlaytime || showPlatform || showProgress || showRewatches) && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: { xs: 1.5, sm: 2 }, rowGap: 2 }}>
          {showPlaytime && (
            <FieldLabel label={t('modal.playtime')}>
              <Box data-playtime sx={{ ...compactFieldSx, gap: 1, px: 1.375 }}>
                {(
                  [
                    ['playtimeHours', 'details.hoursUnit'],
                    ['playtimeMinutes', 'details.minutesUnit'],
                  ] as const
                ).map(([field, unit]) => (
                  <Box key={field} component="label" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, height: '100%' }}>
                    <Box
                      component="input"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      aria-label={t(`modal.${field}`)}
                      placeholder="0"
                      value={form[field]}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        dispatch(patchForm({ [field]: sanitizeIntegerInput(e.target.value).slice(0, 5) }));
                        if (field === 'playtimeHours') skipToMinutes(e.target);
                      }}
                      sx={{ ...bareInputSx, width: `${Math.max(2, form[field].length) + 0.5}ch`, textAlign: 'right' }}
                    />
                    <Box component="span" sx={{ color: 'text.secondary' }}>
                      {t(unit)}
                    </Box>
                  </Box>
                ))}
              </Box>
            </FieldLabel>
          )}
          {showPlatform && (
            <FieldLabel label={t('modal.playedOn')} grow>
              <Select
                size="small"
                readOnly={readOnly}
                value={form.platformPlayedOn}
                displayEmpty
                inputProps={{ 'aria-label': t('modal.playedOn') }}
                onChange={(e) => dispatch(patchForm({ platformPlayedOn: e.target.value }))}
                sx={{
                  '&&&&': { minHeight: 0, height: COMPACT_HEIGHT },
                  maxWidth: { xs: '100%', sm: 240 },
                  ...(readOnly && { '& .MuiSelect-icon': { display: 'none' } }),
                  fontSize: '0.875rem',
                }}
              >
                <MenuItem value="">
                  <Box component="span" sx={{ color: 'text.secondary' }}>
                    {t('modal.notSelected')}
                  </Box>
                </MenuItem>
                {platformOptions.map((platform) => (
                  <MenuItem key={platform} value={platform}>
                    {platform}
                  </MenuItem>
                ))}
              </Select>
            </FieldLabel>
          )}
          {showProgress && (
            <FieldLabel label={t('modal.progress')}>
              <Stepper
                label={t('modal.progress')}
                lessLabel={t('details.episodesLess')}
                moreLabel={t('details.episodesMore')}
                value={watched}
                max={episodeLimit}
                suffix={
                  form.numberOfEpisodes != null
                    ? t('modal.ofEpisodes', { count: form.numberOfEpisodes })
                    : t('modal.episodes', { count: watched })
                }
                readOnly={readOnly || complete}
                onChange={setWatched}
              />
            </FieldLabel>
          )}
          {showRewatches && (
            <FieldLabel label={isGame ? t('modal.replays') : t('modal.rewatches')}>
              <Stepper
                label={isGame ? t('modal.replays') : t('modal.rewatches')}
                lessLabel={isGame ? t('modal.decreaseReplays') : t('modal.decreaseRewatches')}
                moreLabel={isGame ? t('modal.increaseReplays') : t('modal.increaseRewatches')}
                value={form.rewatchCount}
                readOnly={readOnly}
                onChange={(rewatchCount) => dispatch(patchForm({ rewatchCount }))}
              />
            </FieldLabel>
          )}
        </Box>
      )}

      <Stack spacing={0.5}>
        <StreamingServices key={`streaming:${searchKey}`} />
        {item && !readOnly && <EntryLists key={`lists:${openId}`} entryId={item.id} />}
      </Stack>
      <NextSeasonButton />
    </Stack>
  );
}

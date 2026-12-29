'use client';

import { FormEvent, useEffect, useId, useState, type ReactNode } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { CoverDetails } from './CoverDetails';
import { CoverGlow } from './CoverGlow';
import { MediaModalTabs } from './MediaModalTabs';
import { episodeProgress, getCoverProvider } from './constants';
import { MediaTypeSelect } from './MediaTypeSelect';
import { RatingQuiz } from './overview/RatingQuiz';
import { RatingRow } from './overview/RatingRow';
import { OverviewTab } from './overview/OverviewTab';
import { DetailsTab } from './details/DetailsTab';
import { JournalTab } from './journal/JournalTab';
import { FriendsTab } from './friends/FriendsTab';
import { NotesTab } from './notes/NotesTab';
import { palette } from '@/lib/palette';
import { getRatingQuestions } from '@/lib/devicePrefs';
import { CloseIcon } from '@/lib/icons';
import { useCloseOnBack } from '@/lib/useCloseOnBack';
import { useIsLow, useIsMobile } from '@/lib/useIsMobile';
import { useOwnSettings } from '@/lib/useOwnSettings';
import { useOwnRatingsHidden, useRatingDisplay } from '@/lib/useRatingFormat';
import { countsAsFinished, formatMediaTitle, isGameType, supportsRewatches, unifiedStatusLabel } from '@/types/media';
import { getApiErrorMessage } from '@/utils/apiError';
import { useT } from '@/i18n';
import { mediaTypeLabel } from '@/i18n/labels';
import { toIsoDateOrNull } from '@/utils/date';
import { getStatusColor } from '@/utils/mediaStatus';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  closeMediaModal,
  formPlaytime,
  openEditMediaModal,
  patchForm,
} from '@/redux/slices/mediaModalSlice';
import { entriesEndpoints } from '@/redux/api/entriesEndpoints';
import {
  useCreateMediaEntryMutation,
  useDeleteMediaEntryMutation,
  useUpdateMediaEntryMutation,
} from '@/redux/api';

// Fade-in replayed whenever a panel becomes displayed
const FADE_IN = {
  '@keyframes modalTabFade': { from: { opacity: 0, transform: 'translateY(4px)' }, to: { opacity: 1, transform: 'none' } },
  animation: 'modalTabFade 200ms ease-out',
} as const;

// Only the active panel is displayed; the fade replays on each switch. Content is built when it is first shown and stays.
function Panel({ active, children }: { active: boolean; children: ReactNode }) {
  const [shown, setShown] = useState(active);
  if (active && !shown) setShown(true);
  return (
    <Box sx={{ gridArea: '1 / 1', minWidth: 0, display: active ? 'block' : 'none', ...FADE_IN }}>{shown && children}</Box>
  );
}

// Fieldset reset; in friend view it disables the editable parts while tabs stay clickable.
const FIELDSET_STYLE = { border: 'none', margin: 0, padding: 0, minInlineSize: 0 } as const;

// Create/edit media dialog with overview, details, and journal tabs.
export function MediaModal() {
  const dispatch = useAppDispatch();
  const t = useT();
  const isMobile = useIsMobile();
  const isLow = useIsLow();
  const fullScreen = isMobile || isLow;
  const titleId = useId();
  // Loads the preferences for everything in here that only reads them from the store.
  useOwnSettings();
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const readOnly = Boolean(viewingAs);
  const { isOpen: open, openId, editingItem: item, activeTab, form, openedForm, lookupLoading, fetchError } =
    useAppSelector((state) => state.mediaModal);
  const isEdit = item != null;
  const [confirming, setConfirming] = useState<'delete' | 'discard' | null>(null);
  const [asking, setAsking] = useState(false);
  const ratingDisplay = useRatingDisplay();
  const ratingsHidden = useOwnRatingsHidden();
  const [createMediaEntry, createState] = useCreateMediaEntryMutation();
  const [updateMediaEntry, updateState] = useUpdateMediaEntryMutation();
  const [deleteMediaEntry, deleteState] = useDeleteMediaEntryMutation();
  const usesIgdb = isGameType(form.mediaType);
  const isMovie = form.mediaType === 'Movie';
  const isTv = form.mediaType === 'Series' || form.mediaType === 'Anime';
  const progress = episodeProgress(form);
  const usesTmdb = isMovie || isTv;
  const isBook = form.mediaType === 'Book';
  const statusStyle = getStatusColor(form.status);

  const isBusy =
    createState.isLoading || updateState.isLoading || deleteState.isLoading || lookupLoading;
  // 412: the entry was saved elsewhere (e.g. a Steam sync) after this form was opened.
  const isConflict =
    isEdit && updateState.isError && (updateState.error as { status?: unknown } | undefined)?.status === 412;
  const isError =
    ((isEdit ? updateState.isError : createState.isError) || deleteState.isError) && !isConflict;
  const error = deleteState.isError
    ? deleteState.error
    : isEdit
      ? updateState.error
      : createState.error;
  const errorMessage = getApiErrorMessage(
    error,
    deleteState.isError
      ? t('modal.deleteFailed')
      : isEdit
        ? t('modal.updateFailed')
        : t('modal.createFailed'),
    t,
  );

  useEffect(() => {
    if (!open) return;
    createState.reset();
    updateState.reset();
    deleteState.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item]);

  const handleClose = () => {
    if (isBusy || !open) return;
    if (!readOnly && JSON.stringify(form) !== JSON.stringify(openedForm)) {
      setConfirming('discard');
      return;
    }
    dispatch(closeMediaModal());
  };
  useCloseOnBack(open, handleClose);

  // overwrite: save even if the entry changed since the form was opened.
  // rating: fresh from the questions, which the form of this render does not have yet.
  const save = async (overwrite: boolean, rating = form.rating) => {
    // !open: the buttons stay clickable while the dialog fades out; a second click would save twice.
    if (readOnly || !open) return;
    const payload = {
      title: form.title.trim(),
      media_type: form.mediaType,
      status: form.status,
      playtime: usesIgdb ? formPlaytime(form) : null,
      external_id: form.externalId.trim() || `manual_${Date.now()}`,
      poster_path: form.posterUrl.trim() || null,
      started_at: toIsoDateOrNull(form.startedAt),
      // Shelved and dropped titles have no end date; the form keeps it in case the status is switched back.
      finished_at: countsAsFinished(form.status) ? toIsoDateOrNull(form.finishedAt) : null,
      rating,
      release_date: usesIgdb || usesTmdb ? form.releaseDate || null : null,
      platforms: usesIgdb ? form.platforms : null,
      franchises: usesIgdb || isMovie || isBook ? form.franchises : null,
      genres: usesIgdb || usesTmdb || isBook ? form.genres : null,
      developers: usesIgdb ? form.developers : null,
      publishers: usesIgdb || isBook ? form.publishers : null,
      directors: isMovie ? form.directors : null,
      creators: isTv ? form.creators : null,
      production_companies: usesTmdb ? form.productionCompanies : null,
      runtime: isMovie ? form.runtime : null,
      total_runtime: isTv ? form.totalRuntime : null,
      last_air_date: isTv ? form.lastAirDate || null : null,
      number_of_seasons: isTv ? form.numberOfSeasons : null,
      number_of_episodes: isTv ? form.numberOfEpisodes : null,
      original_title: form.mediaType === 'Anime' ? form.originalTitle || null : null,
      season_number: isTv ? form.seasonNumber : null,
      season_name: isTv && form.seasonNumber != null ? form.seasonName || null : null,
      authors: isBook ? form.authors : null,
      first_publish_date: isBook ? form.firstPublishDate || null : null,
      number_of_pages: isBook ? form.numberOfPages : null,
      platform_played_on: usesIgdb ? form.platformPlayedOn || null : null,
      played_dates: form.playedDates,
      rewatch_dates: form.rewatchDates.length > 0 ? form.rewatchDates : null,
      played_minutes:
        usesIgdb && Object.keys(form.playedMinutes).length > 0 ? form.playedMinutes : null,
      watched_episodes:
        isTv && Object.keys(form.watchedEpisodes).length > 0 ? form.watchedEpisodes : null,
      episodes_adjustment: isTv
        ? (progress.complete ? progress.watched - progress.journal : form.episodesAdjustment) || null
        : null,
      number_of_rewatches: supportsRewatches(form.mediaType) ? form.rewatchCount : null,
      is_favorite: form.isFavorite,
      hide_season_name: form.hideSeasonName,
      notes: form.notes.trim() || null,
    };

    try {
      if (isEdit && item) {
        await updateMediaEntry({
          id: item.id,
          body: payload,
          expectedUpdatedAt: overwrite ? null : (item.updated_at ?? null),
        }).unwrap();
      } else {
        await createMediaEntry(payload).unwrap();
      }
      dispatch(closeMediaModal());
    } catch {
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const finished = (status: string) => unifiedStatusLabel(status) === 'Finished';
    if (
      !readOnly &&
      open &&
      ratingDisplay === 'rarity' &&
      !ratingsHidden &&
      form.rating == null &&
      finished(form.status) &&
      !(isEdit && finished(openedForm.status)) &&
      getRatingQuestions()
    ) {
      setAsking(true);
      return;
    }
    void save(false);
  };

  // Reopen the form with the entry as it is saved now; edits made here are dropped.
  const handleLoadLatest = async () => {
    if (!item) return;
    const request = dispatch(entriesEndpoints.endpoints.getMediaEntries.initiate(undefined, { forceRefetch: true }));
    try {
      const latest = (await request.unwrap()).find((entry) => entry.id === item.id);
      dispatch(latest ? openEditMediaModal(latest) : closeMediaModal());
    } catch {
      // Keep the form; the conflict message stays visible.
    } finally {
      request.unsubscribe();
    }
  };

  const handleDelete = async () => {
    setConfirming(null);
    if (readOnly || !item) return;
    try {
      await deleteMediaEntry(item.id).unwrap();
      dispatch(closeMediaModal());
    } catch {
    }
  };

  const cover = (
    <CoverDetails
      key={openId}
      posterUrl={form.posterUrl}
      title={form.title}
      externalId={form.externalId}
      mediaType={form.mediaType}
      coverProvider={getCoverProvider(form.mediaType)}
      statusBorder={statusStyle.border}
      statusShadow={statusStyle.bg}
      onApply={(details) => {
        if (!readOnly) dispatch(patchForm(details));
      }}
    />
  );

  return (
    <>
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      fullScreen={fullScreen}
      maxWidth="md"
      aria-labelledby={titleId}
      // Closing: clicks already reach the page behind.
      sx={{ pointerEvents: open ? undefined : 'none', '& .MuiDialog-container': { alignItems: fullScreen ? 'stretch' : 'flex-start' } }}
      slotProps={{
        paper: {
          sx: {
            mt: '5vh',
            // One height for all tabs, so nothing moves on a switch: the calendar just fits.
            height: 'min(712px, 90vh)',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            // The form clips itself; the glow has to reach past the edge.
            overflow: 'visible',
            isolation: 'isolate',
          },
        },
      }}
    >
      {!fullScreen && <CoverGlow url={form.posterUrl.trim()} place="around" />}
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          minHeight: 0,
          overflow: 'hidden',
          position: 'relative',
          isolation: 'isolate',
          borderRadius: 'inherit',
          backgroundColor: palette.surface,
          ...(isLow && { pl: 'env(safe-area-inset-left)', pr: 'env(safe-area-inset-right)' }),
        }}
      >
        <CoverGlow url={form.posterUrl.trim()} place="inside" />
        <Box
          sx={{
            position: 'relative',
            px: { xs: 2, sm: 3 },
            pt: isLow ? 0.25 : { xs: 'max(16px, env(safe-area-inset-top))', sm: 2.5 },
            flexShrink: 0,
            borderBottom: `1px solid ${palette.borderSubtle}`,
            display: 'grid',
            columnGap: 2,
            gridTemplateColumns: isLow ? 'minmax(0, 1fr) auto auto' : 'minmax(0, 1fr) auto',
            gridTemplateAreas: isLow ? '"title tabs close"' : '"title close" "tabs tabs"',
            alignItems: isLow ? 'center' : 'start',
          }}
        >
          <Box sx={{ gridArea: 'title', minWidth: 0 }}>
            {isLow ? null : isEdit && !readOnly ? (
              <MediaTypeSelect />
            ) : (
              <Typography sx={{ color: 'text.secondary', fontSize: '0.8125rem' }}>
                {readOnly ? mediaTypeLabel(t, form.mediaType) : t('modal.newEntry')}
              </Typography>
            )}
            <Typography
              id={titleId}
              component="h2"
              variant="h5"
              noWrap={isLow}
              sx={{
                fontWeight: 700,
                mt: isLow ? 0 : { xs: 0, sm: 0.25 },
                fontSize: isLow ? '1rem' : { xs: '1.25rem', sm: '1.5rem' },
                overflowWrap: 'anywhere',
              }}
            >
              {formatMediaTitle(form.title.trim(), form.hideSeasonName ? null : form.seasonName) ||
                (readOnly ? t('modal.title') : isEdit ? t('modal.editMedia') : t('modal.addMedia'))}
            </Typography>
          </Box>
          <IconButton
            aria-label={t('common.close')}
            onClick={handleClose}
            disabled={isBusy}
            // The larger target must not push the title or the tabs away.
            sx={{ gridArea: 'close', width: 44, height: 44, mt: isLow ? 0 : -1, mb: isLow ? 0 : -1, mr: -1.25, color: 'text.secondary' }}
          >
            <CloseIcon />
          </IconButton>
          <MediaModalTabs />
        </Box>

        <DialogContent
          sx={{
            px: { xs: 2, sm: 3 },
            py: isLow ? 1.5 : { xs: 2, sm: 3 },
            flex: '1 1 auto',
            minHeight: 0,
            overflowY: 'auto',
            overflowX: 'hidden',
            scrollbarGutter: { xs: 'auto', sm: 'stable' },
          }}
        >
          <Stack spacing={2.5}>
            {isError && <Alert severity="error">{errorMessage}</Alert>}
            {isConflict && (
              <Alert
                severity="warning"
                action={
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                    <Button color="inherit" size="small" onClick={() => void handleLoadLatest()} disabled={isBusy}>
                      {t('modal.loadLatest')}
                    </Button>
                    <Button color="inherit" size="small" onClick={() => void save(true)} disabled={isBusy}>
                      {t('modal.overwrite')}
                    </Button>
                  </Stack>
                }
              >
                {t('modal.changedMeanwhile')}
              </Alert>
            )}
            {fetchError && <Alert severity="error">{fetchError}</Alert>}

            <Stack direction="row" spacing={3} sx={{ alignItems: 'flex-start' }}>
              {!isMobile && (
                <Box sx={{ width: 148, flexShrink: 0 }}>
                  <fieldset disabled={readOnly} style={FIELDSET_STYLE}>
                    <Stack spacing={1.5}>
                      {cover}
                      <RatingRow />
                    </Stack>
                  </fieldset>
                </Box>
              )}

              <Box sx={{ flex: 1, minWidth: 0, display: 'grid' }}>
                <Panel active={activeTab === 'overview'}>
                  <fieldset disabled={readOnly} style={FIELDSET_STYLE}>
                    <OverviewTab cover={isMobile ? cover : null} />
                  </fieldset>
                </Panel>
                <Panel key={`details:${openId}`} active={activeTab === 'details'}>
                  <DetailsTab readOnly={readOnly} />
                </Panel>
                <Panel key={`journal:${openId}`} active={activeTab === 'journal'}>
                  <JournalTab readOnly={readOnly} />
                </Panel>
                {!readOnly && (
                  <Panel key={`notes:${openId}`} active={activeTab === 'notes'}>
                    <NotesTab />
                  </Panel>
                )}
                {activeTab === 'friends' && (
                  <Panel active>
                    <FriendsTab />
                  </Panel>
                )}
              </Box>
            </Stack>
          </Stack>
        </DialogContent>

        <DialogActions
          sx={{
            pt: isLow ? 0.75 : 2,
            pb: isLow ? 0.75 : 2,
            flexShrink: 0,
            borderTop: `1px solid ${palette.borderSubtle}`,
            backgroundColor: palette.footerBg,
            '& .MuiButton-root': { minHeight: isLow ? 40 : { xs: 44, sm: 40 }, px: { xs: 1.5, sm: 2 } },
          }}
        >
          {!readOnly && isEdit && item && (
            <Button
              color="error"
              variant="text"
              onClick={() => setConfirming('delete')}
              disabled={isBusy}
              sx={{ mr: 'auto' }}
            >
              {deleteState.isLoading ? t('modal.removing') : t('common.delete')}
            </Button>
          )}
          <Button onClick={handleClose} disabled={isBusy}>
            {readOnly ? t('common.close') : t('common.cancel')}
          </Button>
          {!readOnly && (
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={isBusy || !form.title.trim()}
            >
              {createState.isLoading || updateState.isLoading ? t('common.saving') : t('common.save')}
            </Button>
          )}
        </DialogActions>
      </Box>
    </Dialog>
    <RatingQuiz
      open={open && asking}
      onClose={() => setAsking(false)}
      onSkip={() => {
        setAsking(false);
        void save(false);
      }}
      onDone={(rating) => {
        setAsking(false);
        dispatch(patchForm({ rating }));
        void save(false, rating);
      }}
    />
    <ConfirmDialog
      open={open && confirming === 'delete'}
      title={t('modal.deleteTitle')}
      text={t('modal.deleteConfirm', { title: formatMediaTitle(item?.title ?? '', item?.season_name) })}
      cancelLabel={t('common.cancel')}
      confirmLabel={t('common.delete')}
      onCancel={() => setConfirming(null)}
      onConfirm={() => void handleDelete()}
    />
    <ConfirmDialog
      open={open && confirming === 'discard'}
      title={t('modal.discardTitle')}
      text={t('modal.discardConfirm')}
      cancelLabel={t('modal.keepEditing')}
      confirmLabel={t('common.discard')}
      onCancel={() => setConfirming(null)}
      onConfirm={() => {
        setConfirming(null);
        dispatch(closeMediaModal());
      }}
    />
    </>
  );
}

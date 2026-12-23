'use client';

import { FormEvent, useEffect, useState } from 'react';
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
import { RatingRow } from './overview/RatingRow';
import { OverviewTab } from './overview/OverviewTab';
import { DetailsTab } from './details/DetailsTab';
import { JournalTab } from './journal/JournalTab';
import { FriendsTab } from './friends/FriendsTab';
import { NotesTab } from './notes/NotesTab';
import { palette } from '@/lib/palette';
import { CloseIcon } from '@/lib/icons';
import { useCloseOnBack } from '@/lib/useCloseOnBack';
import { useIsMobile } from '@/lib/useIsMobile';
import { countsAsFinished, formatMediaTitle, isGameType, supportsRewatches } from '@/types/media';
import { getApiErrorMessage } from '@/utils/apiError';
import { useT } from '@/i18n';
import { mediaTypeLabel } from '@/i18n/labels';
import { toIsoDateOrNull } from '@/utils/date';
import { getStatusColor } from '@/utils/mediaStatus';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  closeMediaModal,
  openEditMediaModal,
  patchForm,
  type MediaModalTab,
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

// Only the active panel is displayed, so the modal height follows its content; fade replays on each switch.
function partSx(activeTab: MediaModalTab, tab: MediaModalTab) {
  return { gridArea: '1 / 1', display: activeTab === tab ? 'block' : 'none', ...FADE_IN } as const;
}

// Fieldset reset; in friend view it disables the editable parts while tabs stay clickable.
const FIELDSET_STYLE = { border: 'none', margin: 0, padding: 0, minInlineSize: 0 } as const;

// Create/edit media dialog with overview, details, and journal tabs.
export function MediaModal() {
  const dispatch = useAppDispatch();
  const t = useT();
  const isMobile = useIsMobile();
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const readOnly = Boolean(viewingAs);
  const { isOpen: open, openId, editingItem: item, activeTab, form, openedForm, lookupLoading, fetchError } =
    useAppSelector((state) => state.mediaModal);
  const isEdit = item != null;
  const [confirming, setConfirming] = useState<'delete' | 'discard' | null>(null);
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
  // While a question is open, back answers it with "cancel".
  useCloseOnBack(open, () => (confirming ? setConfirming(null) : handleClose()));

  // overwrite: save even if the entry changed since the form was opened.
  const save = async (overwrite: boolean) => {
    // !open: the buttons stay clickable while the dialog fades out; a second click would save twice.
    if (readOnly || !open) return;
    const payload = {
      title: form.title.trim(),
      media_type: form.mediaType,
      status: form.status,
      playtime:
        usesIgdb && (form.playtimeHours !== '' || form.playtimeMinutes !== '')
          ? Number(form.playtimeHours || 0) * 60 + Number(form.playtimeMinutes || 0)
          : null,
      external_id: form.externalId.trim() || `manual_${Date.now()}`,
      poster_path: form.posterUrl.trim() || null,
      started_at: toIsoDateOrNull(form.startedAt),
      // Shelved and dropped titles have no end date; the form keeps it in case the status is switched back.
      finished_at: countsAsFinished(form.status) ? toIsoDateOrNull(form.finishedAt) : null,
      rating: form.rating,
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
      fullScreen={isMobile}
      maxWidth="md"
      // Closing: clicks already reach the page behind.
      sx={{ pointerEvents: open ? undefined : 'none', '& .MuiDialog-container': { alignItems: isMobile ? 'stretch' : 'flex-start' } }}
      slotProps={{
        paper: {
          sx: {
            mt: { xs: 0, sm: '5vh' },
            maxHeight: { xs: '100dvh', sm: '90vh' },
            display: 'flex',
            flexDirection: 'column',
            // The form clips itself; the glow has to reach past the edge.
            overflow: 'visible',
            isolation: 'isolate',
          },
        },
      }}
    >
      {!isMobile && <CoverGlow url={form.posterUrl.trim()} place="around" />}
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
        }}
      >
        <CoverGlow url={form.posterUrl.trim()} place="inside" />
        <Box
          sx={{
            position: 'relative',
            px: { xs: 2, sm: 3 },
            pt: { xs: 'max(16px, env(safe-area-inset-top))', sm: 2.5 },
            pb: 0,
            flexShrink: 0,
            borderBottom: `1px solid ${palette.borderSubtle}`,
          }}
        >
          {isMobile && (
            <IconButton
              aria-label={t('common.close')}
              onClick={handleClose}
              disabled={isBusy}
              sx={{ position: 'absolute', top: 'max(6px, env(safe-area-inset-top))', right: 6, width: 44, height: 44 }}
            >
              <CloseIcon />
            </IconButton>
          )}
          {isEdit && !readOnly ? (
            <MediaTypeSelect />
          ) : (
            <Typography sx={{ color: 'text.secondary', fontSize: '0.8rem' }}>
              {readOnly ? mediaTypeLabel(t, form.mediaType) : t('modal.newEntry')}
            </Typography>
          )}
          <Typography
            variant="h5"
            sx={{ fontWeight: 700, mt: { xs: 0, sm: 0.25 }, pr: { xs: 5, sm: 0 }, fontSize: { xs: '1.25rem', sm: '1.5rem' }, overflowWrap: 'anywhere' }}
          >
            {formatMediaTitle(form.title.trim(), form.hideSeasonName ? null : form.seasonName) ||
              (readOnly ? t('modal.media') : isEdit ? t('modal.editMedia') : t('modal.addMedia'))}
          </Typography>
          <MediaModalTabs />
        </Box>

        <DialogContent
          sx={{
            px: { xs: 2, sm: 3 },
            py: { xs: 2, sm: 3 },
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
                <Box sx={partSx(activeTab, 'overview')}>
                  <fieldset disabled={readOnly} style={FIELDSET_STYLE}>
                    <OverviewTab cover={isMobile ? cover : null} />
                  </fieldset>
                </Box>
                <Box sx={partSx(activeTab, 'details')}>
                  <DetailsTab key={openId} readOnly={readOnly} />
                </Box>
                <Box sx={{ gridArea: '1 / 1', display: activeTab === 'journal' ? 'block' : 'none', ...FADE_IN }}>
                  <JournalTab key={openId} readOnly={readOnly} />
                </Box>
                {!readOnly && (
                  <Box sx={partSx(activeTab, 'notes')}>
                    <NotesTab />
                  </Box>
                )}
                {activeTab === 'friends' && (
                  <Box sx={{ gridArea: '1 / 1', ...FADE_IN }}>
                    <FriendsTab />
                  </Box>
                )}
              </Box>
            </Stack>
          </Stack>
        </DialogContent>

        <DialogActions
          sx={{
            px: { xs: 2, sm: 3 },
            py: 2,
            pb: { xs: 'calc(16px + env(safe-area-inset-bottom))', sm: 2 },
            flexShrink: 0,
            flexWrap: 'wrap',
            gap: 1,
            '& > :not(style) ~ :not(style)': { ml: 0 },
            borderTop: `1px solid ${palette.borderSubtle}`,
            backgroundColor: palette.footerBg,
            '& .MuiButton-root': { minHeight: { xs: 44, sm: 'auto' }, px: { xs: 1.5, sm: 2 } },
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
              {deleteState.isLoading ? t('modal.removing') : t('common.remove')}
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
    <ConfirmDialog
      open={open && confirming === 'delete'}
      title={t('modal.deleteTitle')}
      text={t('modal.deleteConfirm', { title: item?.title ?? '' })}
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

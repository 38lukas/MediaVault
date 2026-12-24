'use client';

import { useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  Stack,
  TextField,
} from '@mui/material';
import { DialogHeader } from '@/components/common/DialogHeader';
import { EditOutlinedIcon } from '@/lib/icons';
import Image from 'next/image';
import { palette } from '@/lib/palette';
import { useCloseOnBack } from '@/lib/useCloseOnBack';
import { useAppDispatch } from '@/redux/hooks';
import {
  useLazyFetchIgdbGameQuery,
  useLazyFetchTmdbSeasonQuery,
  useLazyFetchTmdbTitleQuery,
  type TmdbMediaType,
} from '@/redux/api';
import {
  igdbGameLoaded,
  lookupSelectionChanged,
  patchForm,
  setFetchError,
  tmdbSeasonSelected,
} from '@/redux/slices/mediaModalSlice';
import type { MediaType } from '@/types/media';
import { parseIgdbExternalId, parseTmdbExternalId, type CoverProvider } from './constants';
import { coverFetchErrorMessage } from './coverFetchError';
import { useT } from '@/i18n';
import { useOwnSettings } from '@/lib/useOwnSettings';

interface CoverDetailsProps {
  posterUrl: string;
  title: string;
  externalId: string;
  mediaType: MediaType;
  coverProvider: CoverProvider | null;
  statusBorder: string;
  statusShadow: string;
  onApply: (details: { externalId: string; posterUrl: string }) => void;
}

// Clickable cover preview with dialog to edit external id and poster URL.
export function CoverDetails({
  posterUrl,
  title,
  externalId,
  mediaType,
  coverProvider,
  statusBorder,
  statusShadow,
  onApply,
}: CoverDetailsProps) {
  const dispatch = useAppDispatch();
  const t = useT();
  const [fetchIgdbGame] = useLazyFetchIgdbGameQuery();
  const [fetchTmdbTitle] = useLazyFetchTmdbTitleQuery();
  const [fetchTmdbSeason] = useLazyFetchTmdbSeasonQuery();
  const { title_language: language } = useOwnSettings();
  const [open, setOpen] = useState(false);
  const [applying, setApplying] = useState(false);
  const [draft, setDraft] = useState({
    externalId: '',
    posterUrl: '',
  });

  const close = () => {
    if (!applying) setOpen(false);
  };
  useCloseOnBack(open, close);

  const handleOpen = () => {
    setDraft({
      externalId,
      posterUrl,
    });
    setOpen(true);
  };

  const handleApply = async () => {
    const nextExternalId = draft.externalId.trim();
    const nextPosterUrl = draft.posterUrl.trim();
    const igdbId =
      coverProvider === 'IGDB' ? parseIgdbExternalId(nextExternalId) : null;
    const tmdb =
      coverProvider === 'TMDB' ? parseTmdbExternalId(nextExternalId, mediaType) : null;

    // Only another picture: reloading the details would undo the user's own title and changes.
    const onlyPoster =
      nextExternalId === externalId.trim() && nextPosterUrl !== '' && nextPosterUrl !== posterUrl.trim();

    if (!coverProvider || onlyPoster || (igdbId == null && tmdb == null)) {
      onApply({
        externalId: nextExternalId,
        posterUrl: nextPosterUrl,
      });
      setOpen(false);
      return;
    }

    setApplying(true);
    dispatch(setFetchError(null));
    dispatch(lookupSelectionChanged({ name: title.trim() || null, loading: true }));
    try {
      let name: string;
      if (igdbId != null) {
        const result = await fetchIgdbGame(igdbId).unwrap();
        dispatch(igdbGameLoaded(result));
        dispatch(patchForm({ externalId: result.external_id }));
        name = result.name;
      } else {
        const { id, seasonNumber } = tmdb!;
        const show = await fetchTmdbTitle({
          id,
          mediaType: mediaType as TmdbMediaType,
          language,
        }).unwrap();
        const season =
          seasonNumber == null
            ? null
            : await fetchTmdbSeason({ showId: id, seasonNumber, language }).unwrap();
        dispatch(tmdbSeasonSelected({ show, season }));
        name = show.name;
      }
      // Keep a manually edited poster URL; the prefilled old one must not hide the fetched cover.
      if (nextPosterUrl && nextPosterUrl !== posterUrl.trim()) {
        dispatch(patchForm({ posterUrl: nextPosterUrl }));
      }
      dispatch(lookupSelectionChanged({ name, loading: false }));
      setOpen(false);
    } catch (err) {
      dispatch(lookupSelectionChanged({ name: null, loading: false }));
      dispatch(setFetchError(coverFetchErrorMessage(err, coverProvider, t)));
      onApply({
        externalId: nextExternalId,
        posterUrl: nextPosterUrl,
      });
      setOpen(false);
    } finally {
      setApplying(false);
    }
  };

  return (
    <>
      <Box
        component="button"
        type="button"
        onClick={handleOpen}
        aria-label={t('cover.editAria')}
        sx={{
          position: 'relative',
          display: 'block',
          width: { xs: 88, sm: 148 },
          p: 0,
          border: 'none',
          borderRadius: 2.5,
          background: 'none',
          cursor: 'pointer',
          lineHeight: 0,
          '&:hover .cover-edit-overlay, &:focus-visible .cover-edit-overlay': {
            opacity: 1,
          },
          '&:focus-visible': {
            outline: `2px solid ${palette.primary}`,
            outlineOffset: 2,
          },
        }}
      >
        <Box
          sx={{
            position: 'relative',
            aspectRatio: '2 / 3',
            borderRadius: 2.5,
            overflow: 'hidden',
            backgroundColor: palette.surfaceElevated,
            border: `1px solid ${statusBorder}`,
            boxShadow: `0 12px 32px ${statusShadow}`,
          }}
        >
          {posterUrl.trim() ? (
            <Image
              src={posterUrl.trim()}
              alt={title || t('cover.previewAlt')}
              fill
              sizes="148px"
              style={{ objectFit: 'cover' }}
            />
          ) : null}
        </Box>
        <Box
          className="cover-edit-overlay"
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 2.5,
            backgroundColor: 'rgba(0, 0, 0, 0.55)',
            opacity: 0,
            transition: 'opacity 0.15s ease',
            color: palette.textOnDark,
            // Friend view: nothing to edit.
            'fieldset:disabled &': { display: 'none' },
            // Touch devices have no hover: keep only a small edit badge in the corner.
            '@media (hover: none)': {
              inset: 'auto 4px 4px auto',
              width: 30,
              height: 30,
              borderRadius: '50%',
              opacity: 1,
              '& svg': { fontSize: 18 },
            },
          }}
        >
          <EditOutlinedIcon sx={{ fontSize: 36 }} />
        </Box>
      </Box>

      <Dialog
        open={open}
        onClose={close}
        fullWidth
        maxWidth="xs"
      >
        <DialogHeader title={t('cover.title')} onClose={close} closeDisabled={applying} />
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label={t('cover.externalId')}
              helperText={
                coverProvider === 'IGDB'
                  ? t('cover.externalIdIgdbHint')
                  : coverProvider === 'TMDB'
                    ? t('cover.externalIdTmdbHint')
                    : coverProvider
                    ? t('cover.externalIdHint', { provider: coverProvider })
                    : t('cover.externalIdGenerated')
              }
              value={draft.externalId}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  externalId: event.target.value,
                }))
              }
              disabled={applying}
              fullWidth
            />
            <TextField
              label={t('cover.posterUrl')}
              helperText={coverProvider ? t('cover.source', { provider: coverProvider }) : undefined}
              value={draft.posterUrl}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  posterUrl: event.target.value,
                }))
              }
              disabled={applying}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={close} disabled={applying}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="contained"
            onClick={() => void handleApply()}
            disabled={applying}
            startIcon={applying ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            {t('common.apply')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

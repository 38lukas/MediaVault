'use client';

import { useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
} from '@mui/material';
import { EditOutlinedIcon } from '@/lib/icons';
import Image from 'next/image';
import { palette } from '@/lib/palette';
import { useAppDispatch } from '@/redux/hooks';
import { useLazyFetchIgdbGameQuery } from '@/redux/api';
import {
  igdbGameLoaded,
  lookupSelectionChanged,
  patchForm,
  setFetchError,
} from '@/redux/slices/mediaModalSlice';
import { parseIgdbExternalId, type CoverProvider } from './constants';
import { coverFetchErrorMessage } from './coverFetchError';
import { useT } from '@/i18n';

interface CoverDetailsProps {
  posterUrl: string;
  title: string;
  externalId: string;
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
  coverProvider,
  statusBorder,
  statusShadow,
  onApply,
}: CoverDetailsProps) {
  const dispatch = useAppDispatch();
  const t = useT();
  const [fetchIgdbGame] = useLazyFetchIgdbGameQuery();
  const [open, setOpen] = useState(false);
  const [applying, setApplying] = useState(false);
  const [draft, setDraft] = useState({
    externalId: '',
    posterUrl: '',
  });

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

    if (igdbId == null) {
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
      const result = await fetchIgdbGame(igdbId).unwrap();
      dispatch(igdbGameLoaded(result));
      dispatch(
        patchForm({
          externalId: result.external_id,
          ...(nextPosterUrl ? { posterUrl: nextPosterUrl } : {}),
        }),
      );
      dispatch(lookupSelectionChanged({ name: result.name, loading: false }));
      setOpen(false);
    } catch (err) {
      dispatch(lookupSelectionChanged({ name: null, loading: false }));
      dispatch(setFetchError(coverFetchErrorMessage(err, 'IGDB', t)));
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
        sx={{
          width: { xs: '100%', md: 220 },
          flexShrink: 0,
          alignSelf: { xs: 'center', md: 'flex-start' },
        }}
      >
        <Box
          component="button"
          type="button"
          onClick={handleOpen}
          aria-label={t('cover.editAria')}
          sx={{
            position: 'relative',
            display: 'block',
            width: { xs: 120, md: 148 },
            mx: { xs: 'auto', md: 0 },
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
            }}
          >
            <EditOutlinedIcon sx={{ fontSize: 36 }} />
          </Box>
        </Box>
      </Box>

      <Dialog
        open={open}
        onClose={() => {
          if (!applying) setOpen(false);
        }}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>{t('cover.title')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label={t('cover.externalId')}
              helperText={
                coverProvider === 'IGDB'
                  ? t('cover.externalIdIgdbHint')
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
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpen(false)} disabled={applying}>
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

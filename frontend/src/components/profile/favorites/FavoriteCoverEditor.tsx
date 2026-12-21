'use client';

import { useState } from 'react';
import { CloseIcon, EditOutlinedIcon } from '@/lib/icons';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
} from '@mui/material';
import { palette } from '@/lib/palette';
import { useIsMobile } from '@/lib/useIsMobile';
import { useT } from '@/i18n';
import { useLazyFetchIgdbGameQuery } from '@/redux/api';
import { parseIgdbExternalId, type CoverProvider } from '@/components/media/mediaModal/constants';
import { coverFetchErrorMessage } from '@/components/media/mediaModal/coverFetchError';

export function FavoriteCoverEditor({
  title,
  externalId,
  posterUrl,
  provider,
  disabled,
  onApply,
  onError,
}: {
  title: string;
  externalId: string;
  posterUrl: string;
  provider: CoverProvider;
  disabled: boolean;
  onApply: (details: {
    externalId: string;
    posterUrl: string;
    title?: string;
  }) => void;
  onError: (message: string) => void;
}) {
  const t = useT();
  const isMobile = useIsMobile();
  const [fetchIgdbGame] = useLazyFetchIgdbGameQuery();
  const [open, setOpen] = useState(false);
  const [applying, setApplying] = useState(false);
  const [draft, setDraft] = useState({ externalId: "", posterUrl: "" });

  const handleOpen = () => {
    setDraft({ externalId, posterUrl });
    setOpen(true);
  };

  const handleApply = async () => {
    const nextExternalId = draft.externalId.trim();
    const nextPosterUrl = draft.posterUrl.trim();
    const igdbId =
      provider === "IGDB" ? parseIgdbExternalId(nextExternalId) : null;

    if (igdbId == null) {
      onApply({ externalId: nextExternalId, posterUrl: nextPosterUrl });
      setOpen(false);
      return;
    }

    setApplying(true);
    try {
      const result = await fetchIgdbGame(igdbId).unwrap();
      onApply({
        title: result.name,
        externalId: result.external_id,
        posterUrl: nextPosterUrl || result.poster_path || "",
      });
      setOpen(false);
    } catch (err) {
      onError(coverFetchErrorMessage(err, "IGDB", t));
      onApply({ externalId: nextExternalId, posterUrl: nextPosterUrl });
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
        disabled={disabled}
        aria-label={t("cover.editAria")}
        sx={{
          position: "relative",
          width: 148,
          flexShrink: 0,
          alignSelf: { xs: "center", sm: "flex-start" },
          p: 0,
          border: "none",
          borderRadius: 2,
          background: "none",
          cursor: "pointer",
          lineHeight: 0,
          "&:hover .cover-edit-overlay, &:focus-visible .cover-edit-overlay": {
            opacity: 1,
          },
        }}
      >
        <Box
          sx={{
            aspectRatio: "2 / 3",
            borderRadius: 2,
            overflow: "hidden",
            backgroundColor: palette.paper,
            border: `1px solid ${palette.border}`,
          }}
        >
          {posterUrl.trim() ? (
            <Box
              component="img"
              src={posterUrl.trim()}
              alt={title || t("cover.previewAlt")}
              sx={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
            />
          ) : null}
        </Box>
        <Box
          className="cover-edit-overlay"
          sx={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 2,
            backgroundColor: "rgba(0, 0, 0, 0.55)",
            opacity: 0,
            transition: "opacity 0.15s ease",
            color: palette.textOnDark,
          }}
        >
          <EditOutlinedIcon sx={{ fontSize: 32 }} />
        </Box>
      </Box>

      <Dialog
        open={open}
        onClose={applying ? undefined : () => setOpen(false)}
        fullWidth
        maxWidth="xs"
        fullScreen={isMobile}
      >
        <DialogTitle sx={{ pr: { xs: 8, sm: 3 } }}>
          {t("cover.title")}
          <IconButton
            aria-label={t("common.close")}
            onClick={() => setOpen(false)}
            disabled={applying}
            sx={{ display: { xs: "inline-flex", sm: "none" }, position: "absolute", right: 8, top: 8, width: 44, height: 44 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label={t("cover.externalId")}
              helperText={
                provider === "IGDB"
                  ? t("cover.externalIdIgdbHint")
                  : t("cover.externalIdHint", { provider })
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
              label={t("cover.posterUrl")}
              helperText={t("cover.posterUrlHint", { provider })}
              value={draft.posterUrl}
              onChange={(event) =>
                setDraft((prev) => ({ ...prev, posterUrl: event.target.value }))
              }
              disabled={applying}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: { xs: 2, sm: 3 }, pb: 2, flexWrap: "wrap", gap: 1 }}>
          <Button onClick={() => setOpen(false)} disabled={applying}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="contained"
            onClick={() => void handleApply()}
            disabled={applying}
            startIcon={
              applying ? (
                <CircularProgress size={16} color="inherit" />
              ) : undefined
            }
          >
            {t("common.apply")}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

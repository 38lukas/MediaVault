'use client';

import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import { CloseIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useIsMobile } from '@/lib/useIsMobile';
import { useT } from '@/i18n';
import { mediaTypeLabel } from '@/i18n/labels';
import { type TmdbMediaType } from '@/redux/api';
import { ChipPicker } from '@/components/media/mediaModal/overview/ChipPicker';
import { IgdbGameSearch } from '@/components/media/mediaModal/overview/IgdbGameSearch';
import { OpenLibraryBookSearch } from '@/components/media/mediaModal/overview/OpenLibraryBookSearch';
import { TmdbTitleSearch } from '@/components/media/mediaModal/overview/TmdbTitleSearch';
import { getCoverProvider } from '@/components/media/mediaModal/constants';
import { coverFetchErrorMessage } from '@/components/media/mediaModal/coverFetchError';
import type { FavoriteCategory, FavoriteSlot } from '@/types/profile';
import { MEDIA_TYPES, isMediaType, type MediaType } from '@/types/media';
import { FavoriteCoverEditor } from './FavoriteCoverEditor';

export const MEDIA_TYPE_SELECTED_COLORS = {
  bg: palette.primary,
  border: palette.primary,
  color: palette.primaryContrast,
};

export function FavoritePickerDialog({
  category,
  slot,
  pending,
  error,
  onClose,
  onSave,
}: {
  category: FavoriteCategory;
  slot: FavoriteSlot;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (pick: {
    title: string;
    mediaType: MediaType;
    externalId: string;
    posterUrl: string;
  }) => void;
}) {
  const typeChoices: readonly MediaType[] | null =
    category === "All"
      ? MEDIA_TYPES
      : category === "Game"
        ? ["Game", "DLC"]
        : null;
  const initialType: MediaType =
    category === "Game"
      ? slot.media_type === "DLC"
        ? "DLC"
        : "Game"
      : category === "All" && isMediaType(slot.media_type ?? "")
        ? (slot.media_type as MediaType)
        : category === "All"
          ? "Game"
          : category;
  const t = useT();
  const isMobile = useIsMobile();
  const [mediaType, setMediaType] = useState<MediaType>(initialType);
  const [title, setTitle] = useState(slot.title ?? "");
  const [externalId, setExternalId] = useState(slot.external_id ?? "");
  const [posterUrl, setPosterUrl] = useState(slot.poster_path ?? "");
  const [detailLoading, setDetailLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const provider = getCoverProvider(mediaType);
  const skipSearchForTitle = slot.title ?? undefined;

  const handleTypeChange = (next: MediaType) => {
    setMediaType(next);
    setTitle("");
    setExternalId("");
    setPosterUrl("");
    setSearchError(null);
  };

  return (
    <Dialog
      open
      onClose={pending ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      fullScreen={isMobile}
    >
      <DialogTitle sx={{ pr: { xs: 8, sm: 3 } }}>
        {t("favorites.dialogTitle", { slot: slot.slot + 1 })}
        <IconButton
            aria-label={t("common.close")}
            onClick={onClose}
            disabled={pending}
            sx={{ display: { xs: "inline-flex", sm: "none" }, position: "absolute", right: 8, top: 8, width: 44, height: 44 }}
          >
            <CloseIcon />
          </IconButton>
      </DialogTitle>
      <DialogContent>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2.5}
          sx={{ pt: 1 }}
        >
          <FavoriteCoverEditor
            title={title}
            externalId={externalId}
            posterUrl={posterUrl}
            provider={provider}
            disabled={pending}
            onApply={(next) => {
              setExternalId(next.externalId);
              setPosterUrl(next.posterUrl);
              if (next.title) setTitle(next.title);
            }}
            onError={(message) => setSearchError(message)}
          />
          <Stack spacing={2} sx={{ flex: 1, minWidth: 0 }}>
            {typeChoices != null ? (
              <ChipPicker
                label={t("favorites.mediaType")}
                options={typeChoices}
                getOptionLabel={(type) => mediaTypeLabel(t, type)}
                value={mediaType}
                onChange={handleTypeChange}
                getSelectedColors={() => MEDIA_TYPE_SELECTED_COLORS}
              />
            ) : (
              <Typography variant="body2" color="text.secondary">
                {t("favorites.searching", { provider })}
              </Typography>
            )}
            {provider === "IGDB" ? (
              <IgdbGameSearch
                key={mediaType}
                open
                title={title}
                skipSearchForTitle={skipSearchForTitle}
                onTitleChange={(value, hadSelection) => {
                  setTitle(value);
                  setSearchError(null);
                  if (hadSelection) {
                    setExternalId("");
                    setPosterUrl("");
                  }
                }}
                onSelectionChange={(_game, loading) =>
                  setDetailLoading(loading)
                }
                onGameLoaded={(game) => {
                  setTitle(game.name);
                  setExternalId(game.external_id);
                  setPosterUrl(game.poster_path ?? "");
                  setSearchError(null);
                }}
                onError={(err) =>
                  setSearchError(coverFetchErrorMessage(err, "IGDB", t))
                }
              />
            ) : provider === "TMDB" ? (
              <TmdbTitleSearch
                key={mediaType}
                open
                title={title}
                mediaType={mediaType as TmdbMediaType}
                skipSearchForTitle={skipSearchForTitle}
                onTitleChange={(value, hadSelection) => {
                  setTitle(value);
                  setSearchError(null);
                  if (hadSelection) {
                    setExternalId("");
                    setPosterUrl("");
                  }
                }}
                onSelectionChange={(_result, loading) =>
                  setDetailLoading(loading)
                }
                onTitleLoaded={(result) => {
                  setTitle(result.name);
                  setExternalId(result.external_id);
                  setPosterUrl(result.poster_path ?? "");
                  setSearchError(null);
                }}
                onError={(err) =>
                  setSearchError(coverFetchErrorMessage(err, "TMDB", t))
                }
              />
            ) : (
              <OpenLibraryBookSearch
                key={mediaType}
                open
                title={title}
                skipSearchForTitle={skipSearchForTitle}
                onTitleChange={(value, hadSelection) => {
                  setTitle(value);
                  setSearchError(null);
                  if (hadSelection) {
                    setExternalId("");
                    setPosterUrl("");
                  }
                }}
                onSelectionChange={(_book, loading) =>
                  setDetailLoading(loading)
                }
                onBookLoaded={(book) => {
                  setTitle(book.name);
                  setExternalId(book.external_id);
                  setPosterUrl(book.poster_path ?? "");
                  setSearchError(null);
                }}
                onError={(err) =>
                  setSearchError(coverFetchErrorMessage(err, "Open Library", t))
                }
              />
            )}
          </Stack>
        </Stack>
        {(searchError || error) && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {searchError || error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: { xs: 2, sm: 3 }, pb: 2, flexWrap: "wrap", gap: 1 }}>
        <Button onClick={onClose} disabled={pending}>
          {t("common.cancel")}
        </Button>
        <Button
          variant="contained"
          disabled={pending || detailLoading || !title.trim()}
          onClick={() =>
            onSave({
              title: title.trim(),
              mediaType,
              externalId,
              posterUrl,
            })
          }
        >
          {pending ? t("common.saving") : t("common.save")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

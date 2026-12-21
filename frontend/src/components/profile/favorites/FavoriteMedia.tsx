'use client';

import { useState } from 'react';
import { AddIcon, CloseIcon, SearchIcon } from '@/lib/icons';
import { Alert, Box, Grid, IconButton } from '@mui/material';
import { palette } from '@/lib/palette';
import { PillSelect } from '@/components/common/PillSelect';
import { SectionDivider } from '@/components/common/SectionDivider';
import { useT, type TranslationKey } from '@/i18n';
import { useUpdateFavoriteSlotMutation } from '@/redux/api';
import { CARD_GRID_COLS } from '@/components/media/MediaGrid';
import type { FavoriteCategory, FavoriteGroup } from '@/types/profile';
import { getApiErrorMessage } from '@/utils/apiError';
import { FALLBACK_POSTER } from '@/lib/images';
import { FavoritePickerDialog } from './FavoritePickerDialog';
import { CrownMark, PEDESTAL_HEIGHTS, Pedestal } from './Pedestal';
import { slotsFor } from './favoriteSlots';

const CROWN_YELLOW = "#f5c518";

const LIST_OPTIONS: { value: FavoriteCategory; label: TranslationKey }[] = [
  { value: "All", label: "favorites.allMedia" },
  { value: "Game", label: "mediaPlural.Game" },
  { value: "Movie", label: "mediaPlural.Movie" },
  { value: "Series", label: "mediaPlural.Series" },
  { value: "Anime", label: "mediaPlural.Anime" },
  { value: "Book", label: "mediaPlural.Book" },
];

interface FavoriteMediaProps {
  favorites: FavoriteGroup[] | undefined;
  readOnly: boolean;
}

// Five favorite covers for the selected list, searched from IGDB, TMDB, or Open Library.
export function FavoriteMedia({ favorites, readOnly }: FavoriteMediaProps) {
  const t = useT();
  const [category, setCategory] = useState<FavoriteCategory>("All");
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updateFavorite, updateState] = useUpdateFavoriteSlotMutation();
  const slots = slotsFor(favorites, category);

  async function save(
    slot: number,
    pick: {
      title: string;
      mediaType: string;
      externalId: string;
      posterUrl: string;
    } | null,
    isNumberOne: boolean,
  ) {
    try {
      await updateFavorite({
        slot,
        category,
        title: pick?.title.trim() || null,
        media_type: pick?.mediaType ?? null,
        external_id: pick ? pick.externalId.trim() || manualExternalId() : null,
        poster_path: pick?.posterUrl.trim() || null,
        is_number_one: pick == null ? false : isNumberOne,
      }).unwrap();
      setError(null);
      setActiveSlot(null);
    } catch (err) {
      setError(getApiErrorMessage(err, t("favorites.updateFailed"), t));
    }
  }

  const active = activeSlot == null ? null : slots[activeSlot];

  return (
    <Box>
      <SectionDivider
        label={t("favorites.title")}
        endAction={
          <PillSelect
            value={category}
            options={LIST_OPTIONS.map((option) => ({ value: option.value, label: t(option.label) }))}
            onChange={setCategory}
            ariaLabel={t("favorites.list")}
          />
        }
      />

      {error && activeSlot == null && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Grid container spacing={{ xs: 1.5, sm: 2 }} sx={{ justifyContent: "center" }}>
        {slots.map((slot) => {
          const title = slot.title;
          return (
            <Grid
              key={slot.slot}
              // Three covers per row on phones so they stay tappable; the shared grid sizes apply from sm.
              size={{ ...CARD_GRID_COLS[0], xs: 4 }}
              sx={{
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
                "&:hover .promote-crown, &:focus-within .promote-crown": {
                  opacity: 1,
                },
                "@media (hover: none)": {
                  "& .promote-crown": { opacity: 0.45 },
                },
              }}
            >
              <Box
                sx={{ display: "flex", justifyContent: "center", height: 42 }}
              >
                {title && slot.is_number_one && (
                  <IconButton
                    size="small"
                    aria-label={
                      readOnly
                        ? t("favorites.isNumberOne", { title })
                        : t("favorites.clearNumberOne", { title })
                    }
                    disabled={readOnly || updateState.isLoading}
                    onClick={() => {
                      if (!readOnly) {
                        save(
                          slot.slot,
                          {
                            title,
                            mediaType: slot.media_type ?? "Game",
                            externalId: slot.external_id ?? "",
                            posterUrl: slot.poster_path ?? "",
                          },
                          false,
                        );
                      }
                    }}
                    title={t("favorites.numberOne")}
                    sx={{
                      color: CROWN_YELLOW,
                      p: 0.25,
                      filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.65))",
                      "&.Mui-disabled": { color: CROWN_YELLOW },
                    }}
                  >
                    <CrownMark />
                  </IconButton>
                )}
                {title && !slot.is_number_one && !readOnly && (
                  <IconButton
                    className="promote-crown"
                    size="small"
                    aria-label={t("favorites.markNumberOneAria", { title })}
                    disabled={updateState.isLoading}
                    onClick={() =>
                      save(
                        slot.slot,
                        {
                          title,
                          mediaType: slot.media_type ?? "Game",
                          externalId: slot.external_id ?? "",
                          posterUrl: slot.poster_path ?? "",
                        },
                        true,
                      )
                    }
                    title={t("favorites.markNumberOne")}
                    sx={{
                      color: CROWN_YELLOW,
                      p: 0.25,
                      opacity: 0,
                      transition: "opacity 0.15s ease",
                    }}
                  >
                    <CrownMark />
                  </IconButton>
                )}
              </Box>

              <Box sx={{ px: "7%" }}>
                {title ? (
                  <Box
                    sx={{
                      position: "relative",
                      "&:hover .favorite-actions, &:focus-within .favorite-actions":
                        { opacity: 1 },
                      "@media (hover: none)": {
                        "& .favorite-actions": { opacity: 1 },
                      },
                    }}
                  >
                    <Box
                      role={readOnly ? undefined : "button"}
                      tabIndex={readOnly ? undefined : 0}
                      aria-label={readOnly ? title : t("favorites.editAria", { title })}
                      onClick={() => {
                        if (!readOnly) setActiveSlot(slot.slot);
                      }}
                      onKeyDown={(event) => {
                        if (readOnly) return;
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setActiveSlot(slot.slot);
                        }
                      }}
                      sx={{
                        aspectRatio: "2 / 3",
                        borderRadius: 1.5,
                        overflow: "hidden",
                        cursor: readOnly ? "default" : "pointer",
                        border: `1px solid ${slot.is_number_one ? CROWN_YELLOW : palette.border}`,
                        boxShadow: slot.is_number_one
                          ? "0 0 0 1px rgba(245, 197, 24, 0.45), 0 8px 18px rgba(0,0,0,0.35)"
                          : "0 8px 18px rgba(0,0,0,0.28)",
                        backgroundColor: palette.paper,
                      }}
                    >
                      <Box
                        component="img"
                        src={slot.poster_path || FALLBACK_POSTER}
                        alt={title}
                        draggable={false}
                        sx={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: "block",
                        }}
                      />
                    </Box>
                    {!readOnly && (
                      <Box
                        className="favorite-actions"
                        sx={{
                          position: "absolute",
                          top: 6,
                          right: 6,
                          display: "flex",
                          flexDirection: "column",
                          gap: 0.5,
                          opacity: 0,
                          transition: "opacity 0.15s ease",
                        }}
                      >
                        <IconButton
                          size="small"
                          aria-label={t("favorites.change", { slot: slot.slot + 1 })}
                          disabled={updateState.isLoading}
                          onClick={() => setActiveSlot(slot.slot)}
                          sx={actionButtonSx}
                        >
                          <SearchIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                        <IconButton
                          size="small"
                          aria-label={t("favorites.removeAria", { title })}
                          disabled={updateState.isLoading}
                          onClick={() => save(slot.slot, null, false)}
                          sx={actionButtonSx}
                        >
                          <CloseIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Box>
                    )}
                  </Box>
                ) : (
                  <Box
                    component="button"
                    type="button"
                    aria-label={t("favorites.addAria", { slot: slot.slot + 1 })}
                    disabled={readOnly || updateState.isLoading}
                    onClick={() => setActiveSlot(slot.slot)}
                    sx={{
                      width: "100%",
                      aspectRatio: "2 / 3",
                      borderRadius: 1.5,
                      border: `1px dashed ${palette.borderStrong}`,
                      backgroundColor: palette.fieldBg,
                      color: palette.primary,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: readOnly ? "default" : "pointer",
                      font: "inherit",
                      p: 0,
                      "&:hover": readOnly
                        ? undefined
                        : {
                            backgroundColor: palette.selectedBg,
                            borderColor: palette.primary,
                          },
                      "&:disabled": { cursor: "default" },
                    }}
                  >
                    {!readOnly && <AddIcon sx={{ fontSize: 52 }} />}
                  </Box>
                )}
              </Box>
              <Pedestal
                highlight={Boolean(title && slot.is_number_one)}
                height={PEDESTAL_HEIGHTS[slot.slot] ?? PEDESTAL_HEIGHTS[0]}
              />
            </Grid>
          );
        })}
      </Grid>

      {active != null && !readOnly && (
        <FavoritePickerDialog
          key={`${category}:${active.slot}:${active.external_id ?? "empty"}`}
          category={category}
          slot={active}
          pending={updateState.isLoading}
          error={error}
          onClose={() => {
            if (!updateState.isLoading) {
              setError(null);
              setActiveSlot(null);
            }
          }}
          onSave={(pick) => save(active.slot, pick, active.is_number_one)}
        />
      )}
    </Box>
  );
}

const actionButtonSx = {
  width: 26,
  height: 26,
  color: "#fff",
  backgroundColor: "rgba(0,0,0,0.62)",
  "&:hover": { backgroundColor: "rgba(0,0,0,0.82)" },
  // Bigger tap targets on touch screens.
  "@media (hover: none)": { width: 36, height: 36 },
} as const;

// Id for a favorite typed in by hand (no TMDB/IGDB/Open Library match).
function manualExternalId(): string {
  return `manual_${Date.now()}`;
}

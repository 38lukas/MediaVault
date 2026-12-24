'use client';

import { useState } from 'react';
import { Alert, Box, Button, Grid, Snackbar } from '@mui/material';
import { PillSelect } from '@/components/common/PillSelect';
import { SectionDivider } from '@/components/common/SectionDivider';
import { useT, type TranslationKey } from '@/i18n';
import { palette } from '@/lib/palette';
import { MOBILE_NAV_HEIGHT } from '@/lib/theme';
import { useUpdateFavoriteSlotMutation } from '@/redux/api';
import { CARD_GRID_COLS } from '@/components/media/MediaGrid';
import type { FavoriteCategory, FavoriteGroup, FavoriteSlot } from '@/types/profile';
import { getApiErrorMessage } from '@/utils/apiError';
import { FavoritePickerDialog } from './FavoritePickerDialog';
import { FavoriteSlotCard } from './FavoriteSlotCard';
import { slotsFor } from './favoriteSlots';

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
  // The favorite just removed, with its list, for the undo message.
  const [removed, setRemoved] = useState<{ slot: FavoriteSlot; category: FavoriteCategory } | null>(null);
  const [noticeOpen, setNoticeOpen] = useState(false);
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
    list = category,
  ): Promise<boolean> {
    // Another change could fill the free place, so the undo ends here.
    setNoticeOpen(false);
    try {
      await updateFavorite({
        slot,
        category: list,
        title: pick?.title.trim() || null,
        media_type: pick?.mediaType ?? null,
        external_id: pick ? pick.externalId.trim() || manualExternalId() : null,
        poster_path: pick?.posterUrl.trim() || null,
        is_number_one: pick == null ? false : isNumberOne,
      }).unwrap();
      setError(null);
      setActiveSlot(null);
      return true;
    } catch (err) {
      setError(getApiErrorMessage(err, t("favorites.updateFailed"), t));
      return false;
    }
  }

  async function remove(slot: FavoriteSlot) {
    if (!(await save(slot.slot, null, false))) return;
    setRemoved({ slot, category });
    setNoticeOpen(true);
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
        {slots.map((slot) => (
          <Grid
            key={slot.slot}
            // Three covers per row on phones so they stay tappable; the shared grid sizes apply from sm.
            size={{ ...CARD_GRID_COLS[0], xs: 4 }}
            sx={{ minWidth: 0, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}
          >
            <FavoriteSlotCard
              slot={slot}
              readOnly={readOnly}
              disabled={updateState.isLoading}
              onEdit={() => setActiveSlot(slot.slot)}
              onRemove={() => remove(slot)}
              onCrown={(isNumberOne) =>
                save(slot.slot, pickOf(slot), isNumberOne)
              }
            />
          </Grid>
        ))}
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

      <Snackbar
        key={`${removed?.category}-${removed?.slot.slot}-${removed?.slot.external_id}`}
        open={noticeOpen}
        autoHideDuration={8000}
        onClose={(_event, reason) => reason !== "clickaway" && setNoticeOpen(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        sx={{ bottom: { xs: `calc(${MOBILE_NAV_HEIGHT}px + env(safe-area-inset-bottom) + 8px)`, sm: 24 } }}
        message={removed && t("favorites.removed", { title: removed.slot.title ?? "" })}
        slotProps={{
          content: {
            sx: {
              color: "text.primary",
              backgroundColor: palette.surfaceElevated,
              border: `1px solid ${palette.borderStrong}`,
            },
          },
        }}
        action={
          removed && (
            <Button
              size="small"
              onClick={() => save(removed.slot.slot, pickOf(removed.slot), removed.slot.is_number_one, removed.category)}
            >
              {t("journal.log.undo")}
            </Button>
          )
        }
      />
    </Box>
  );
}

function pickOf(slot: FavoriteSlot) {
  return {
    title: slot.title ?? "",
    mediaType: slot.media_type ?? "Game",
    externalId: slot.external_id ?? "",
    posterUrl: slot.poster_path ?? "",
  };
}

// Id for a favorite typed in by hand (no TMDB/IGDB/Open Library match).
function manualExternalId(): string {
  return `manual_${Date.now()}`;
}

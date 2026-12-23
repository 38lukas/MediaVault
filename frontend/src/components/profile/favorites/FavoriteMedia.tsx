'use client';

import { useState } from 'react';
import { Alert, Box, Grid } from '@mui/material';
import { PillSelect } from '@/components/common/PillSelect';
import { SectionDivider } from '@/components/common/SectionDivider';
import { useT, type TranslationKey } from '@/i18n';
import { useUpdateFavoriteSlotMutation } from '@/redux/api';
import { CARD_GRID_COLS } from '@/components/media/MediaGrid';
import type { FavoriteCategory, FavoriteGroup } from '@/types/profile';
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
              onRemove={() => save(slot.slot, null, false)}
              onCrown={(isNumberOne) =>
                save(
                  slot.slot,
                  {
                    title: slot.title ?? "",
                    mediaType: slot.media_type ?? "Game",
                    externalId: slot.external_id ?? "",
                    posterUrl: slot.poster_path ?? "",
                  },
                  isNumberOne,
                )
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
    </Box>
  );
}

// Id for a favorite typed in by hand (no TMDB/IGDB/Open Library match).
function manualExternalId(): string {
  return `manual_${Date.now()}`;
}

'use client';

import { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Typography,
} from '@mui/material';
import { useUnlockSecret } from '@/components/achievements/SecretAchievements';
import { CasinoOutlinedIcon, ImageOutlinedIcon } from '@/lib/icons';
import { FilterPill } from '@/components/library/FilterPill';
import { GenrePicker } from '@/components/library/GenrePicker';
import { useT } from '@/i18n';
import { mediaTypeLabel, statusLabel, typeFilterLabel } from '@/i18n/labels';
import { palette } from '@/lib/palette';
import { mediaDisplayTitle, TYPE_FILTERS, type MediaItem, type TypeFilter } from '@/types/media';
import { genreKeys, genreLabel, type GenreKey, type GenreMode } from '@/utils/genres';
import { pickCandidates, pickRandom, plannedEntries } from '@/utils/randomPick';

interface RandomPickDialogProps {
  open: boolean;
  items: readonly MediaItem[];
  // The library's current filters; changes here do not write back.
  initialTypeFilter: TypeFilter;
  initialGenres: GenreKey[];
  initialGenreMode: GenreMode;
  onClose: () => void;
  onOpenItem: (item: MediaItem) => void;
}

// Random pick: draws a random planned entry (backlog / watchlist), filtered by type and genre.
// Mount it only while open so the filters start fresh each time.
export function RandomPickDialog({
  open,
  items,
  initialTypeFilter,
  initialGenres,
  initialGenreMode,
  onClose,
  onOpenItem,
}: RandomPickDialogProps) {
  const t = useT();
  const [typeFilter, setTypeFilter] = useState<TypeFilter>(initialTypeFilter);
  const [genres, setGenres] = useState<GenreKey[]>(initialGenres);
  const [genreMode, setGenreMode] = useState<GenreMode>(initialGenreMode);
  const [includeWishlist, setIncludeWishlist] = useState(false);
  const [pickedId, setPickedId] = useState<number | null>(null);

  const planned = useMemo(
    () => plannedEntries(items, typeFilter, includeWishlist),
    [items, typeFilter, includeWishlist],
  );
  const candidates = useMemo(
    () => pickCandidates(items, { typeFilter, genres, genreMode, includeWishlist }),
    [items, typeFilter, genres, genreMode, includeWishlist],
  );
  const picked = candidates.find((item) => item.id === pickedId) ?? null;

  // Easter egg: ten rolls in one sitting.
  const unlockSecret = useUnlockSecret();
  const rolls = useRef(0);
  const roll = () => {
    setPickedId(pickRandom(candidates, pickedId)?.id ?? null);
    rolls.current += 1;
    if (rolls.current === 10) unlockSecret('fate');
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <CasinoOutlinedIcon sx={{ color: palette.primary }} />
        {t('library.pickForMe')}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {TYPE_FILTERS.map((type) => (
              <FilterPill
                key={type}
                selected={typeFilter === type}
                aria-pressed={typeFilter === type}
                onClick={() => setTypeFilter(type)}
              >
                {typeFilterLabel(t, type)}
              </FilterPill>
            ))}
          </Box>

          <GenrePicker
            items={planned}
            value={genres}
            mode={genreMode}
            onChange={(next) => {
              setGenres(next);
              if (next.length < 2) setGenreMode('any');
            }}
            onModeChange={setGenreMode}
            limit={8}
          />

          <FormControlLabel
            control={<Checkbox checked={includeWishlist} onChange={(e) => setIncludeWishlist(e.target.checked)} />}
            label={t('picker.includeWishlist')}
          />

          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {t('picker.candidates', { count: candidates.length })}
          </Typography>

          {picked ? (
            <Box
              sx={{
                display: 'flex',
                gap: 2,
                p: 1.5,
                borderRadius: 2,
                border: `1px solid ${palette.border}`,
                backgroundColor: palette.surface,
              }}
            >
              <Box
                sx={{
                  position: 'relative',
                  width: { xs: 80, sm: 96 },
                  flexShrink: 0,
                  aspectRatio: '2 / 3',
                  borderRadius: 1.5,
                  overflow: 'hidden',
                  backgroundColor: palette.paper,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {picked.poster_path ? (
                  <Image
                    src={picked.poster_path}
                    alt={mediaDisplayTitle(picked)}
                    fill
                    sizes="96px"
                    style={{ objectFit: 'cover' }}
                  />
                ) : (
                  <ImageOutlinedIcon sx={{ color: 'text.disabled' }} />
                )}
              </Box>
              <Stack spacing={0.75} sx={{ minWidth: 0 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.25, overflowWrap: 'anywhere' }}>
                  {mediaDisplayTitle(picked)}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {mediaTypeLabel(t, picked.media_type)} · {statusLabel(t, picked.status)}
                </Typography>
                {picked.genres && picked.genres.length > 0 && (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {[...new Set(picked.genres.flatMap(genreKeys))].slice(0, 4).map((genre) => (
                      <Chip key={genre} label={genreLabel(t, genre)} size="small" variant="outlined" />
                    ))}
                  </Box>
                )}
              </Stack>
            </Box>
          ) : candidates.length === 0 ? (
            <Typography sx={{ color: 'text.secondary', textAlign: 'center', py: 3 }}>{t('picker.empty')}</Typography>
          ) : null}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1, '& > :not(style) ~ :not(style)': { ml: 0 } }}>
        <Button color="inherit" onClick={onClose}>
          {t('picker.close')}
        </Button>
        {picked && (
          <Button variant="outlined" onClick={() => onOpenItem(picked)}>
            {t('picker.open')}
          </Button>
        )}
        <Button
          variant="contained"
          startIcon={<CasinoOutlinedIcon />}
          disabled={candidates.length === 0}
          onClick={roll}
        >
          {picked ? t('picker.again') : t('picker.pick')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

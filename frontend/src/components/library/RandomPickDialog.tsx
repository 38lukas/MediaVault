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
import { CasinoOutlinedIcon, ImageOutlinedIcon, TYPE_FILTER_ICONS } from '@/lib/icons';
import { MultiFilterSelect } from '@/components/library/MultiFilterSelect';
import { useT } from '@/i18n';
import { mediaTypeLabel, statusLabel, typeFilterLabel } from '@/i18n/labels';
import { palette } from '@/lib/palette';
import { OUTLINED_SELECTED, TAB_IDLE } from '@/lib/theme';
import { mediaDisplayTitle, TYPE_FILTERS, type MediaItem, type TypeFilter } from '@/types/media';
import { genresOf, pickCandidates, pickRandom, plannedEntries } from '@/utils/randomPick';

interface RandomPickDialogProps {
  open: boolean;
  items: readonly MediaItem[];
  initialTypeFilter: TypeFilter;
  onClose: () => void;
  onOpenItem: (item: MediaItem) => void;
}

// "Pick something for me": draws a random planned entry (backlog / watchlist), filtered by type and genre.
// Mount it only while open so the filters start fresh each time.
export function RandomPickDialog({ open, items, initialTypeFilter, onClose, onOpenItem }: RandomPickDialogProps) {
  const t = useT();
  const [typeFilter, setTypeFilter] = useState<TypeFilter>(initialTypeFilter);
  const [genres, setGenres] = useState<string[]>([]);
  const [includeWishlist, setIncludeWishlist] = useState(false);
  const [pickedId, setPickedId] = useState<number | null>(null);

  const genreOptions = useMemo(
    () => genresOf(plannedEntries(items, typeFilter, includeWishlist)),
    [items, typeFilter, includeWishlist],
  );
  // Selected genres that no longer exist for the current type are ignored, not cleared.
  const activeGenres = useMemo(() => genres.filter((g) => genreOptions.includes(g)), [genres, genreOptions]);
  const candidates = useMemo(
    () => pickCandidates(items, { typeFilter, genres: activeGenres, includeWishlist }),
    [items, typeFilter, activeGenres, includeWishlist],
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
        {t('picker.title')}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {TYPE_FILTERS.map((type) => {
              const Icon = TYPE_FILTER_ICONS[type];
              const selected = typeFilter === type;
              return (
                <Chip
                  key={type}
                  icon={<Icon sx={{ fontSize: 18 }} />}
                  label={typeFilterLabel(t, type)}
                  clickable
                  variant="outlined"
                  aria-pressed={selected}
                  onClick={() => setTypeFilter(type)}
                  sx={{ ...(selected ? OUTLINED_SELECTED : TAB_IDLE), '& .MuiChip-icon': { color: 'inherit' } }}
                />
              );
            })}
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Box sx={{ flex: { xs: '1 1 100%', sm: '1 1 220px' } }}>
              <MultiFilterSelect
                label={t('picker.genres')}
                options={genreOptions}
                value={activeGenres}
                onChange={setGenres}
                renderOption={(genre) => genre}
              />
            </Box>
            <FormControlLabel
              control={
                <Checkbox checked={includeWishlist} onChange={(e) => setIncludeWishlist(e.target.checked)} />
              }
              label={t('picker.includeWishlist')}
            />
          </Box>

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
                    {picked.genres.slice(0, 4).map((genre) => (
                      <Chip key={genre} label={genre} size="small" variant="outlined" />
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

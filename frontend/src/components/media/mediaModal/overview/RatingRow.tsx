'use client';

import { Box, IconButton } from '@mui/material';
import { StarRating } from '@/components/common/StarRating';
import { FavoriteBorderIcon, FavoriteIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useT } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { patchForm } from '@/redux/slices/mediaModalSlice';

// Rating and favorite heart of the entry, under the cover (phones: beside it).
export function RatingRow() {
  const dispatch = useAppDispatch();
  const t = useT();
  const rating = useAppSelector((state) => state.mediaModal.form.rating);
  const readOnly = useAppSelector((state) => Boolean(state.auth.viewingAs));
  const isFavorite = useAppSelector((state) => state.mediaModal.form.isFavorite);
  const Heart = isFavorite ? FavoriteIcon : FavoriteBorderIcon;
  return (
    <Box
      role="group"
      aria-label={t('modal.rating')}
      sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', '& .MuiRating-root': { fontSize: '1.4rem' } }}
    >
      <StarRating value={rating} readOnly={readOnly} onChange={(value) => dispatch(patchForm({ rating: value }))} />
      <IconButton
        aria-label={isFavorite ? t('modal.removeFavorite') : t('modal.markFavorite')}
        aria-pressed={isFavorite}
        title={isFavorite ? t('modal.favorite') : t('modal.markFavorite')}
        onClick={() => dispatch(patchForm({ isFavorite: !isFavorite }))}
        sx={{ p: 0.5, mr: -0.5, color: isFavorite ? palette.primary : 'grey.600' }}
      >
        <Heart sx={{ fontSize: { xs: '1.6rem', sm: '1.35rem' } }} />
      </IconButton>
    </Box>
  );
}

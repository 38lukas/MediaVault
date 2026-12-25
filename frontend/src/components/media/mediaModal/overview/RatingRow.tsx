'use client';

import { useState } from 'react';
import { Box, Button, IconButton, Typography } from '@mui/material';
import { StarRating } from '@/components/common/StarRating';
import { getRatingQuestions } from '@/lib/devicePrefs';
import { FavoriteBorderIcon, FavoriteIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useRatingDisplay } from '@/lib/useRatingFormat';
import { isOngoing } from '@/types/media';
import { useT } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { patchForm } from '@/redux/slices/mediaModalSlice';
import { RatingQuiz } from './RatingQuiz';

// Rating and favorite heart of the entry, under the cover (phones: beside it).
export function RatingRow() {
  const dispatch = useAppDispatch();
  const t = useT();
  const rating = useAppSelector((state) => state.mediaModal.form.rating);
  const readOnly = useAppSelector((state) => Boolean(state.auth.viewingAs));
  const status = useAppSelector((state) => state.mediaModal.form.status);
  const display = useRatingDisplay();
  // Rarities are given once a title is done, so nobody has to think about them before.
  const later = display === 'rarity' && rating == null && !readOnly && isOngoing(status);
  const isFavorite = useAppSelector((state) => state.mediaModal.form.isFavorite);
  const [asking, setAsking] = useState(false);
  const quiz = display === 'rarity' && !readOnly && getRatingQuestions();
  const Heart = isFavorite ? FavoriteIcon : FavoriteBorderIcon;
  return (
    <>
    <Box
      role="group"
      aria-label={t('modal.rating')}
      sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', '& .MuiRating-root': { fontSize: '1.4rem' } }}
    >
      {later ? (
        <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.75rem' }}>
          {t('rating.later')}
        </Typography>
      ) : (
        <StarRating value={rating} readOnly={readOnly} onChange={(value) => dispatch(patchForm({ rating: value }))} />
      )}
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
    {quiz && (
      <>
        <Button size="small" variant="outlined" fullWidth disabled={isOngoing(status)} onClick={() => setAsking(true)}>
          {t('quiz.start')}
        </Button>
        <RatingQuiz
          open={asking}
          onClose={() => setAsking(false)}
          onDone={(value) => {
            dispatch(patchForm({ rating: value }));
            setAsking(false);
          }}
        />
      </>
    )}
    </>
  );
}

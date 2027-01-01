'use client';

import { Box, Typography, useMediaQuery } from '@mui/material';
import { MediaCard } from '@/components/media/MediaCard';
import { useGetMediaEntriesQuery } from '@/redux/api';
import { useT } from '@/i18n';
import { useOwnRatingsHidden, useRatingDisplay } from '@/lib/useRatingFormat';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setCardDetails, type CardDetail } from '@/redux/slices/settingsSlice';
import { unifiedStatusLabel, type MediaItem } from '@/types/media';
import { SettingGroup, SwitchRow } from './parts';

// A finished title from the user's own library, filled up so that every switch has something to show.
function previewItem(entries: MediaItem[], fallbackTitle: string): MediaItem {
  const finished = entries.filter((entry) => unifiedStatusLabel(entry.status) === 'Finished' && entry.poster_path);
  const entry = finished.find((item) => item.rating != null && item.finished_at) ?? finished.at(0);
  return {
    id: 0,
    username: '',
    external_id: '',
    title: fallbackTitle,
    media_type: 'Movie',
    status: 'Watched',
    ...entry,
    rating: entry?.rating ?? 9,
    finished_at: entry?.finished_at ?? '2026-05-01',
    is_favorite: true,
    number_of_rewatches: 1,
    notes: '…', // Only its presence shows, as a symbol.
  };
}

// A dropped title, so the preview shows the gray look and the dot.
function droppedItem(entries: MediaItem[], fallback: MediaItem): MediaItem {
  return entries.find((entry) => entry.status === 'Dropped' && entry.poster_path) ?? { ...fallback, status: 'Dropped' };
}

const HOVER_DETAILS = ['tilt', 'flash', 'title', 'rating', 'status', 'fact', 'badges'] as const satisfies readonly CardDetail[];

// How library cards look; applies at once and stays on this device.
export function LibraryCardsPage() {
  const t = useT();
  const dispatch = useAppDispatch();
  const details = useAppSelector((state) => state.settings.cardDetails);
  // Touch screens cannot hover: only the symbols ever show there.
  const touch = useMediaQuery('(hover: none)', { noSsr: true });
  // With stars and points the glow around the card tells the status, there is no dot to switch.
  const ratingsHidden = useOwnRatingsHidden();
  const byRarity = useRatingDisplay() === 'rarity' && !ratingsHidden;
  const { data: entries = [] } = useGetMediaEntriesQuery();
  const sample = previewItem(entries, t('settings.cards.previewTitle'));

  const row = (id: CardDetail, hint: boolean) => (
    <SwitchRow
      key={id}
      title={t(`settings.cards.${id}`)}
      hint={hint ? t(`settings.cards.${id as 'fact' | 'badges' | 'dot' | 'dropped' | 'tilt' | 'flash'}Hint`) : undefined}
      checked={details[id]}
      onChange={(checked) => dispatch(setCardDetails({ [id]: checked }))}
    />
  );

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row-reverse' },
        alignItems: { xs: 'stretch', md: 'flex-start' },
        gap: { xs: 2, md: 3 },
      }}
    >
      <Box
        role="img"
        aria-label={t('settings.cards.preview')}
        sx={{ display: 'flex', gap: 2.5, justifyContent: 'center', flexShrink: 0, px: 0.5, pt: { xs: 1.5, md: 0 }, '& > *': { width: { xs: 132, md: 140 } } }}
      >
        <Box>
          <MediaCard item={sample} revealed={!touch} />
        </Box>
        <Box>
          <MediaCard item={droppedItem(entries, sample)} />
        </Box>
      </Box>
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
        <SettingGroup title={t('settings.cards.groupLook')}>
          {byRarity && row('dot', true)}
          {row('dropped', true)}
        </SettingGroup>
        <SettingGroup title={touch ? undefined : t('settings.cards.groupHover')}>
          {HOVER_DETAILS.filter((id) => (!touch || id === 'badges') && (id !== 'rating' || !ratingsHidden)).map((id) =>
            row(id, id === 'fact' || id === 'badges' || id === 'tilt' || id === 'flash'),
          )}
        </SettingGroup>
        {touch && (
          <Typography variant="body2" color="textSecondary">
            {t('settings.cards.touchHint')}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

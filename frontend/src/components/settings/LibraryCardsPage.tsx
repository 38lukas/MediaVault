'use client';

import { Box, Typography, useMediaQuery } from '@mui/material';
import { MediaCard } from '@/components/media/MediaCard';
import { useGetMediaEntriesQuery } from '@/redux/api';
import { useT } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { CARD_DETAILS, setCardDetails } from '@/redux/slices/settingsSlice';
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
  };
}

// What library cards show on hover; applies at once and stays on this device.
export function LibraryCardsPage() {
  const t = useT();
  const dispatch = useAppDispatch();
  const details = useAppSelector((state) => state.settings.cardDetails);
  // Touch screens cannot hover: only the symbols ever show there.
  const touch = useMediaQuery('(hover: none)', { noSsr: true });
  const { data: entries = [] } = useGetMediaEntriesQuery();

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row-reverse' },
        alignItems: { xs: 'stretch', md: 'flex-start' },
        gap: { xs: 1, md: 6 },
        pt: 2,
      }}
    >
      <Box sx={{ width: { xs: 132, md: 200 }, mx: { xs: 'auto', md: 1 }, flexShrink: 0 }}>
        <Box role="img" aria-label={t('settings.cards.preview')}>
          <MediaCard item={previewItem(entries, t('settings.cards.previewTitle'))} revealed={!touch} />
        </Box>
        <Typography variant="body2" aria-hidden sx={{ display: { xs: 'none', md: 'block' }, textAlign: 'center', color: 'text.secondary', mt: 1.5 }}>
          {t('settings.cards.preview')}
        </Typography>
      </Box>
      <Box sx={{ flex: 1, minWidth: 0, mt: { md: -2 } }}>
        <SettingGroup>
          {CARD_DETAILS.filter((id) => !touch || id === 'badges').map((id) => (
            <SwitchRow
              key={id}
              title={t(`settings.cards.${id}`)}
              hint={id === 'fact' || id === 'badges' ? t(`settings.cards.${id}Hint`) : undefined}
              checked={details[id]}
              onChange={(checked) => dispatch(setCardDetails({ [id]: checked }))}
            />
          ))}
        </SettingGroup>
        {touch && (
          <Typography variant="body2" color="textSecondary" sx={{ pt: 1.5 }}>
            {t('settings.cards.touchHint')}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

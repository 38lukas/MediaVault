'use client';

import { useState } from 'react';
import { Box, Typography } from '@mui/material';
import { StarRating } from '@/components/common/StarRating';
import { MediaCard } from '@/components/media/MediaCard';
import { useLocale, useT } from '@/i18n';
import { ratingWord } from '@/i18n/labels';
import {
  ALL_QUESTIONS,
  getQuestionCount,
  getRatingQuestions,
  QUESTION_COUNTS,
  setQuestionCount,
  setRatingQuestions,
} from '@/lib/devicePrefs';
import { RARITIES, RARITY, type Rarity } from '@/lib/rarity';
import { useGetMediaEntriesQuery, useGetOwnSettingsQuery } from '@/redux/api';
import { useAppDispatch } from '@/redux/hooks';
import { setRatingFilter } from '@/redux/slices/libraryUiSlice';
import { RATING_DISPLAYS, unifiedStatusLabel, type MediaItem } from '@/types/media';
import { PreviewOption } from './PreviewOption';
import { useSaveFeedback, useSaveSettings } from './SaveFeedback';
import { SelectRow, SettingGroup, SwitchRow } from './parts';

// The rating the three choices show side by side.
const SAMPLE_RATING = 9;

// A title of the user's own with this rarity, or an empty card.
function sampleItem(entries: MediaItem[], rarity: Rarity, name: string): MediaItem {
  const { ratings, saves } = RARITY[rarity];
  const rated = entries.filter(
    (entry) =>
      entry.rating != null &&
      ratings.includes(entry.rating) &&
      entry.poster_path &&
      unifiedStatusLabel(entry.status) === 'Finished',
  );
  return (
    rated.find((entry) => entry.is_favorite) ??
    rated.at(0) ?? { id: 0, username: '', external_id: '', title: name, media_type: 'Movie', status: 'Watched', rating: saves }
  );
}

// How ratings look: the three ways side by side, and the chosen one on the user's own titles.
export function LibraryRatingPage() {
  const t = useT();
  const locale = useLocale();
  const dispatch = useAppDispatch();
  const save = useSaveSettings();
  const { data: settings } = useGetOwnSettingsQuery();
  const { data: entries = [] } = useGetMediaEntriesQuery();
  if (!settings) return null;

  // A server without this setting yet counts as on.
  const shown = settings.show_own_ratings !== false;
  const toggle = (
    <SettingGroup>
      <SwitchRow
        title={t('settings.rating.show')}
        hint={t('settings.rating.showHint')}
        checked={shown}
        onChange={(value) => save({ show_own_ratings: value })}
      />
    </SettingGroup>
  );
  // Everything below shows the user's own ratings or is about giving them.
  if (!shown) return toggle;

  const display = settings.rating_display;
  const byRarity = display === 'rarity';
  const stars = (rating: number) => (rating / 2).toLocaleString(locale);

  return (
    <>
      {toggle}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: { xs: 1, sm: 1.25 } }}>
        {RATING_DISPLAYS.map((id) => (
          <PreviewOption
            key={id}
            label={t(`settings.rating.${id}`)}
            preview={
              <Box aria-hidden sx={{ height: '100%', display: 'grid', placeItems: 'center' }}>
                <StarRating value={SAMPLE_RATING} readOnly size="small" display={id} />
              </Box>
            }
            selected={settings.rating_display === id}
            onSelect={() => {
              if (settings.rating_display === id) return;
              // A filter for 4.5 stars would look like one for a whole rarity.
              dispatch(setRatingFilter([]));
              save({ rating_display: id });
            }}
          />
        ))}
      </Box>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 0.75 }}>
        {t('settings.rating.note')}
      </Typography>

      <SettingGroup
        title={t(`settings.rating.preview.${display}`)}
        hint={byRarity ? t('settings.rating.previewHint') : undefined}
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(3, minmax(0, 1fr))', sm: 'repeat(5, minmax(0, 1fr))' },
            columnGap: { xs: 2, sm: 2.5 },
            rowGap: 3,
            py: 1,
          }}
        >
          {RARITIES.map((rarity) => {
            const item = sampleItem(entries, rarity, t(`rating.rarity.${rarity}`));
            const rating = item.rating ?? RARITY[rarity].saves;
            // A rarity covers several ratings, stars and points stand for themselves.
            const ratings = byRarity ? RARITY[rarity].ratings : [rating];
            const count = entries.filter((entry) => entry.rating != null && ratings.includes(entry.rating)).length;
            const [low, high] = [ratings[0], ratings[ratings.length - 1]];
            return (
              <Box key={rarity} sx={{ textAlign: 'center' }}>
                <Box aria-hidden>
                  <MediaCard item={item} display={display} />
                </Box>
                {/* Same height for all three ways, so nothing moves on a switch. */}
                <Box sx={{ mt: 1.25, height: 24, display: 'grid', placeItems: 'center' }}>
                  {byRarity ? (
                    <Typography sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, fontWeight: 700, color: RARITY[rarity].ink }}>
                      {t(`rating.rarity.${rarity}`)}
                    </Typography>
                  ) : (
                    <StarRating value={rating} readOnly size="small" display={display} />
                  )}
                </Box>
                <Typography variant="body2" noWrap sx={{ color: 'text.secondary', fontSize: '0.8125rem' }}>
                  {byRarity
                    ? `${low === high ? stars(low) : `${stars(low)}–${stars(high)}`} ★`
                    : ratingWord(t, rating / 2)}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.8125rem' }}>
                  {t(count === 1 ? 'settings.rating.count_one' : 'settings.rating.count', { count })}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </SettingGroup>
      {byRarity && <QuestionSettings />}
    </>
  );
}

// The questions that make the rarity of a finished title; kept on this device.
function QuestionSettings() {
  const t = useT();
  const report = useSaveFeedback();
  const [ask, setAsk] = useState(getRatingQuestions);
  const [count, setCount] = useState(getQuestionCount);
  return (
    <SettingGroup title={t('settings.rating.questions')}>
      <SwitchRow
        title={t('settings.rating.ask')}
        hint={t('settings.rating.askHint')}
        note={t('settings.deviceOnly')}
        checked={ask}
        onChange={(value) => {
          setRatingQuestions(value);
          setAsk(value);
          report();
        }}
      />
      <SelectRow
        title={t('settings.rating.questionCount')}
        hint={t('settings.rating.questionCountHint')}
        disabled={!ask}
        value={count}
        options={QUESTION_COUNTS.map((value) => ({
          value,
          label: value === ALL_QUESTIONS ? t('settings.rating.allQuestions') : String(value),
        }))}
        onChange={(value) => {
          setQuestionCount(value);
          setCount(value);
          report();
        }}
      />
    </SettingGroup>
  );
}

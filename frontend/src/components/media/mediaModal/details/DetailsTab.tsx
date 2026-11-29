'use client';

import { Box, CircularProgress, Stack, Typography } from '@mui/material';
import { useLocale, useT, type TFunction } from '@/i18n';
import { formatDisplayDate } from '@/utils/date';
import { useAppSelector } from '@/redux/hooks';
import type { MediaForm } from '@/redux/slices/mediaModalSlice';
import { getCoverProvider } from '../constants';

interface MetadataRow {
  label: string;
  value: string;
}

function formatCount(value: number | null): string {
  return value == null ? '' : `${value}`;
}

// "12 h 30 min" for long totals, plain minutes below an hour.
function formatRuntime(minutes: number, t: TFunction): string {
  const hours = Math.floor(minutes / 60);
  return hours === 0
    ? t('details.runtimeValue', { minutes })
    : t('details.runtimeHours', { hours, minutes: minutes % 60 });
}

// Rows shown for the form's media type (TMDB for movies / shows, Open Library for books, IGDB otherwise).
function metadataRows(form: MediaForm, t: TFunction, locale: string): MetadataRow[] {
  const date = (value: string) => formatDisplayDate(value, locale);
  if (form.mediaType === 'Movie') {
    return [
      { label: t('details.releaseDate'), value: date(form.releaseDate) },
      { label: t('details.genres'), value: form.genres.join(', ') },
      { label: t('details.collection'), value: form.franchises.join(', ') },
      { label: t('details.director'), value: form.directors.join(', ') },
      { label: t('details.productionCompanies'), value: form.productionCompanies.join(', ') },
      {
        label: t('details.runtime'),
        value: form.runtime == null ? '' : t('details.runtimeValue', { minutes: form.runtime }),
      },
    ];
  }
  if (form.mediaType === 'Series' || form.mediaType === 'Anime') {
    return [
      ...(form.mediaType === 'Anime'
        ? [{ label: t('details.originalTitle'), value: form.originalTitle }]
        : []),
      { label: t('details.firstAired'), value: date(form.releaseDate) },
      { label: t('details.lastAired'), value: date(form.lastAirDate) },
      { label: t('details.genres'), value: form.genres.join(', ') },
      { label: t('details.createdBy'), value: form.creators.join(', ') },
      { label: t('details.productionCompanies'), value: form.productionCompanies.join(', ') },
      form.seasonNumber != null
        ? { label: t('details.season'), value: form.seasonName }
        : { label: t('details.seasons'), value: formatCount(form.numberOfSeasons) },
      { label: t('details.episodes'), value: formatCount(form.numberOfEpisodes) },
      {
        label: t('details.totalRuntime'),
        value: form.totalRuntime == null ? '' : formatRuntime(form.totalRuntime, t),
      },
    ];
  }
  if (form.mediaType === 'Book') {
    return [
      { label: t('details.author'), value: form.authors.join(', ') },
      { label: t('details.firstPublished'), value: form.firstPublishDate },
      { label: t('details.subjects'), value: form.genres.join(', ') },
      { label: t('details.publishers'), value: form.publishers.join(', ') },
      { label: t('details.series'), value: form.franchises.join(', ') },
    ];
  }
  return [
    { label: t('details.platforms'), value: form.platforms.join(', ') },
    { label: t('details.genres'), value: form.genres.join(', ') },
    { label: t('details.releaseDate'), value: date(form.releaseDate) },
    { label: t('details.developer'), value: form.developers.join(', ') },
    { label: t('details.publisher'), value: form.publishers.join(', ') },
    { label: t('details.franchises'), value: form.franchises.join(', ') },
  ];
}

// Read-only IGDB / TMDB / Open Library metadata panel for the media modal.
export function DetailsTab() {
  const t = useT();
  const locale = useLocale();
  const form = useAppSelector((state) => state.mediaModal.form);
  const loading = useAppSelector(
    (state) => state.mediaModal.lookupSelected && state.mediaModal.lookupLoading,
  );
  const metadata = metadataRows(form, t, locale);

  return (
    <Box>
      <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 700 }}>
        {t('details.heading', { provider: getCoverProvider(form.mediaType) })}
      </Typography>
      {loading ? (
        <CircularProgress size={18} />
      ) : (
        <Stack spacing={1.5}>
          {metadata.map(({ label, value }) => (
            <Box key={label}>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                {label}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.primary', overflowWrap: 'anywhere' }}>
                {value || '—'}
              </Typography>
            </Box>
          ))}
        </Stack>
      )}
    </Box>
  );
}

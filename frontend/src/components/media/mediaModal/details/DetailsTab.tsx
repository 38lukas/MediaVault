'use client';

import { useMemo, useState } from 'react';
import {
  Autocomplete,
  Box,
  Chip,
  IconButton,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { InfoMark } from '@/components/settings/parts';
import { Loader } from '@/components/layout/Loader';
import {
  CheckIcon,
  ContentCopyOutlinedIcon,
  ContentPasteOutlinedIcon,
  EditOutlinedIcon,
} from '@/lib/icons';
import { useLocale, useT, type TFunction, type TranslationKey } from '@/i18n';
import { dateValue, formatDisplayDate, toDateInputValue, toIsoDateOrNull } from '@/utils/date';
import { formatDuration } from '@/utils/duration';
import { useOwnSettings } from '@/lib/useOwnSettings';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { useGetMediaEntriesQuery } from '@/redux/api';
import { patchForm, type MediaForm } from '@/redux/slices/mediaModalSlice';
import type { MediaItem } from '@/types/media';
import { getCoverProvider, sanitizeIntegerInput } from '../constants';
import { DateField } from '../overview/DateField';

type ListKey =
  | 'genres'
  | 'franchises'
  | 'directors'
  | 'productionCompanies'
  | 'creators'
  | 'authors'
  | 'publishers'
  | 'platforms'
  | 'developers';
type DateKey = 'releaseDate' | 'lastAirDate';
type NumberKey = 'runtime' | 'totalRuntime' | 'numberOfSeasons' | 'numberOfEpisodes' | 'numberOfPages';
type TextKey = 'originalTitle' | 'seasonName' | 'firstPublishDate';

type FieldSpec = { label: string } & (
  | { kind: 'list'; key: ListKey }
  | { kind: 'date'; key: DateKey }
  | { kind: 'number'; key: NumberKey; format?: (value: number) => string }
  | { kind: 'text'; key: TextKey }
);

// Library field per form list, used for autocomplete suggestions from the user's own entries.
const LIBRARY_LIST_FIELD: Record<ListKey, keyof MediaItem> = {
  genres: 'genres',
  franchises: 'franchises',
  directors: 'directors',
  productionCompanies: 'production_companies',
  creators: 'creators',
  authors: 'authors',
  publishers: 'publishers',
  platforms: 'platforms',
  developers: 'developers',
};

// Fields shown for the form's media type (TMDB for movies / shows, Open Library for books, IGDB otherwise).
function metadataFields(form: MediaForm, t: TFunction, pageSeconds: { book: number; manga: number }): FieldSpec[] {
  if (form.mediaType === 'Movie') {
    return [
      { label: t('details.releaseDate'), kind: 'date', key: 'releaseDate' },
      { label: t('details.genres'), kind: 'list', key: 'genres' },
      { label: t('details.collection'), kind: 'list', key: 'franchises' },
      { label: t('details.director'), kind: 'list', key: 'directors' },
      { label: t('details.productionCompanies'), kind: 'list', key: 'productionCompanies' },
      {
        label: t('details.runtime'),
        kind: 'number',
        key: 'runtime',
        format: (minutes) => t('common.durationMinutes', { minutes }),
      },
    ];
  }
  if (form.mediaType === 'Series' || form.mediaType === 'Anime') {
    return [
      ...(form.mediaType === 'Anime'
        ? [{ label: t('details.originalTitle'), kind: 'text', key: 'originalTitle' } as const]
        : []),
      { label: t('details.firstAired'), kind: 'date', key: 'releaseDate' },
      { label: t('details.lastAired'), kind: 'date', key: 'lastAirDate' },
      { label: t('details.genres'), kind: 'list', key: 'genres' },
      { label: t('details.createdBy'), kind: 'list', key: 'creators' },
      { label: t('details.productionCompanies'), kind: 'list', key: 'productionCompanies' },
      form.seasonNumber != null
        ? { label: t('details.season'), kind: 'text', key: 'seasonName' }
        : { label: t('details.seasons'), kind: 'number', key: 'numberOfSeasons' },
      { label: t('details.episodes'), kind: 'number', key: 'numberOfEpisodes' },
      {
        label: t('details.totalRuntime'),
        kind: 'number',
        key: 'totalRuntime',
        format: (minutes) => formatDuration(t, minutes),
      },
    ];
  }
  if (form.mediaType === 'Book') {
    // Same rule as reading_minutes() in the backend.
    const isManga = form.genres.some((genre) => genre.trim().toLowerCase() === 'manga');
    const seconds = isManga ? pageSeconds.manga : pageSeconds.book;
    return [
      { label: t('details.author'), kind: 'list', key: 'authors' },
      { label: t('details.firstPublished'), kind: 'text', key: 'firstPublishDate' },
      {
        label: t('details.pages'),
        kind: 'number',
        key: 'numberOfPages',
        format: (pages) =>
          t('details.pagesAndTime', { pages, time: formatDuration(t, Math.max(1, Math.round((pages * seconds) / 60))) }),
      },
      { label: t('details.subjects'), kind: 'list', key: 'genres' },
      { label: t('details.publishers'), kind: 'list', key: 'publishers' },
      { label: t('details.series'), kind: 'list', key: 'franchises' },
    ];
  }
  return [
    { label: t('details.platforms'), kind: 'list', key: 'platforms' },
    { label: t('details.genres'), kind: 'list', key: 'genres' },
    { label: t('details.releaseDate'), kind: 'date', key: 'releaseDate' },
    { label: t('details.developer'), kind: 'list', key: 'developers' },
    { label: t('details.publisher'), kind: 'list', key: 'publishers' },
    { label: t('details.franchises'), kind: 'list', key: 'franchises' },
  ];
}

function displayValue(field: FieldSpec, form: MediaForm, locale: string): string {
  switch (field.kind) {
    case 'list':
      return form[field.key].join(', ');
    case 'date':
      return dateValue(form[field.key]) === null ? '' : formatDisplayDate(form[field.key], locale);
    case 'number': {
      const value = form[field.key];
      if (!value) return ''; // Providers send 0 for unknown.
      return field.format ? field.format(value) : `${value}`;
    }
    case 'text':
      return form[field.key].trim();
  }
}

// Header icon buttons reach 40px touch size on phones.
const touchSx = { width: { xs: 40, sm: 'auto' }, height: { xs: 40, sm: 'auto' } };

const CLIPBOARD_KEY = 'mediavault:detailsClipboard';
type DetailsClipboard = { mediaType: string; values: Record<string, unknown> };

// Stored details clipboard; anything unreadable or malformed counts as empty.
function readClipboard(): DetailsClipboard | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(CLIPBOARD_KEY) ?? 'null');
    return typeof parsed?.mediaType === 'string' && parsed.values && typeof parsed.values === 'object'
      ? parsed
      : null;
  } catch {
    return null;
  }
}

function matchesKind(kind: FieldSpec['kind'], value: unknown): boolean {
  if (kind === 'list') return Array.isArray(value) && value.every((v) => typeof v === 'string');
  if (kind === 'number') return value === null || typeof value === 'number';
  return typeof value === 'string';
}

interface DetailsTabProps {
  readOnly?: boolean;
}

// IGDB / TMDB / Open Library metadata panel; the pencil switches to manual editing of the draft.
export function DetailsTab({ readOnly = false }: DetailsTabProps) {
  const t = useT();
  const locale = useLocale();
  const dispatch = useAppDispatch();
  const form = useAppSelector((state) => state.mediaModal.form);
  const loading = useAppSelector(
    (state) => state.mediaModal.lookupSelected && state.mediaModal.lookupLoading,
  );
  const [editing, setEditing] = useState(false);
  const isEditing = editing && !readOnly;
  const { data: libraryItems } = useGetMediaEntriesQuery(undefined, { skip: !isEditing });
  const { book_page_seconds, manga_page_seconds } = useOwnSettings();
  const fields = metadataFields(form, t, { book: book_page_seconds, manga: manga_page_seconds });
  const filled = fields
    .map((field) => ({ field, value: displayValue(field, form, locale) }))
    .filter(({ value }) => value);
  const [clipboard, setClipboard] = useState(readClipboard);
  const [notice, setNotice] = useState<TranslationKey | null>(null);
  const canPaste = clipboard?.mediaType === form.mediaType;
  // Season names belong to one specific season, so they are never copied.
  const copyableFields = fields.filter((field) => field.key !== 'seasonName');

  const copyDetails = () => {
    const data = {
      mediaType: form.mediaType,
      values: Object.fromEntries(copyableFields.map((field) => [field.key, form[field.key]])),
    };
    try {
      localStorage.setItem(CLIPBOARD_KEY, JSON.stringify(data));
    } catch {
      return;
    }
    setClipboard(data);
    setNotice('details.copied');
  };

  const pasteDetails = () => {
    if (!clipboard || !canPaste) return;
    const patch = Object.fromEntries(
      copyableFields
        .filter((field) => field.key in clipboard.values && matchesKind(field.kind, clipboard.values[field.key]))
        .map((field) => [field.key, clipboard.values[field.key]]),
    ) as Partial<MediaForm>;
    dispatch(patchForm(patch));
    setNotice('details.pasted');
  };

  // Distinct values per list field across the library, sorted, for dropdown suggestions.
  const suggestions = useMemo(() => {
    const result = {} as Record<ListKey, string[]>;
    for (const key of Object.keys(LIBRARY_LIST_FIELD) as ListKey[]) {
      const values = new Set<string>();
      for (const item of libraryItems ?? []) {
        const list = item[LIBRARY_LIST_FIELD[key]];
        if (Array.isArray(list)) list.forEach((v) => typeof v === 'string' && values.add(v));
      }
      result[key] = [...values].sort((a, b) => a.localeCompare(b, locale));
    }
    return result;
  }, [libraryItems, locale]);

  const renderInput = (field: FieldSpec) => {
    switch (field.kind) {
      case 'list':
        return (
          <Autocomplete
            multiple
            freeSolo
            size="small"
            options={suggestions[field.key]}
            value={form[field.key]}
            onChange={(_, value) => {
              const cleaned = [...new Set(value.map((v) => v.trim()).filter(Boolean))];
              dispatch(patchForm({ [field.key]: cleaned }));
            }}
            renderValue={(value, getItemProps) =>
              value.map((option, index) => {
                const { key, ...itemProps } = getItemProps({ index });
                return <Chip key={key} size="small" label={option} {...itemProps} />;
              })
            }
            autoSelect
            renderInput={(params) => (
              <TextField
                {...params}
                // Enter adds the typed chip; never submit the surrounding media form.
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.preventDefault();
                }}
                label={field.label}
                placeholder={form[field.key].length === 0 ? t('details.addValue') : undefined}
              />
            )}
          />
        );
      case 'date':
        return (
          <DateField
            label={field.label}
            value={toDateInputValue(form[field.key])}
            onChange={(value) => dispatch(patchForm({ [field.key]: toIsoDateOrNull(value) ?? '' }))}
          />
        );
      case 'number':
        return (
          <TextField
            label={field.label}
            size="small"
            fullWidth
            value={form[field.key] ?? ''}
            onChange={(e) => {
              const digits = sanitizeIntegerInput(e.target.value).slice(0, 7);
              dispatch(patchForm({ [field.key]: digits === '' ? null : Number(digits) }));
            }}
            slotProps={{
              htmlInput: { inputMode: 'numeric' },
              input: {
                endAdornment:
                  field.key === 'runtime' || field.key === 'totalRuntime' ? (
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {t('details.minutesUnit')}
                    </Typography>
                  ) : undefined,
              },
            }}
          />
        );
      case 'text':
        return (
          <TextField
            label={field.label}
            size="small"
            fullWidth
            value={form[field.key]}
            onChange={(e) => dispatch(patchForm({ [field.key]: e.target.value }))}
          />
        );
    }
  };

  return (
    <Box>
      <Stack direction="row" sx={{ alignItems: 'center', mb: 2, gap: 1 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, flex: 1 }}>
          {t('details.heading', { provider: getCoverProvider(form.mediaType) })}{' '}
          {isEditing && <InfoMark text={t('details.listHint')} />}
        </Typography>
        <Tooltip title={t('details.copy')}>
          <span>
            <IconButton size="small" aria-label={t('details.copy')} onClick={copyDetails} disabled={loading} sx={touchSx}>
              <ContentCopyOutlinedIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
        {!readOnly && (
          <Tooltip title={canPaste ? t('details.paste') : t('details.pasteUnavailable')}>
            <span>
              <IconButton
                size="small"
                aria-label={t('details.paste')}
                onClick={pasteDetails}
                sx={touchSx}
                disabled={loading || !canPaste}
              >
                <ContentPasteOutlinedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        )}
        {!readOnly && (
          <Tooltip title={isEditing ? t('details.doneEditing') : t('details.edit')}>
            <span>
              <IconButton
                size="small"
                aria-label={isEditing ? t('details.doneEditing') : t('details.edit')}
                onClick={() => setEditing((prev) => !prev)}
                sx={touchSx}
                disabled={loading}
                color={isEditing ? 'primary' : 'default'}
              >
                {isEditing ? <CheckIcon fontSize="small" /> : <EditOutlinedIcon fontSize="small" />}
              </IconButton>
            </span>
          </Tooltip>
        )}
      </Stack>
      {loading ? (
        <Loader label={t('loading.details')} size="inline" />
      ) : isEditing ? (
        <Stack spacing={2}>
          {fields.map((field) => (
            <Box key={field.key}>{renderInput(field)}</Box>
          ))}
        </Stack>
      ) : (
        <Stack spacing={1.5}>
          {filled.length === 0 && (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {t('details.empty')}
            </Typography>
          )}
          {filled.map(({ field, value }) => (
            <Box key={field.key}>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                {field.label}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.primary', overflowWrap: 'anywhere' }}>
                {value}
              </Typography>
            </Box>
          ))}
        </Stack>
      )}
      <Snackbar
        open={notice != null}
        autoHideDuration={2500}
        onClose={(_event, reason) => reason !== 'clickaway' && setNotice(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        sx={{ bottom: { xs: 'calc(88px + env(safe-area-inset-bottom))', sm: 24 } }}
        message={notice ? t(notice) : ''}
      />
    </Box>
  );
}

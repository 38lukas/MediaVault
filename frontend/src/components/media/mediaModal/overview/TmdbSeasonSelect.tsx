'use client';

import { useEffect, useRef, useState } from 'react';
import { VisibilityIcon, VisibilityOffIcon } from '@/lib/icons';
import { CircularProgress, IconButton, MenuItem, TextField } from '@mui/material';
import { palette } from '@/lib/palette';
import { useT } from '@/i18n';
import { FieldAction, FIELD_SPINNER_RIGHT_PX } from './FieldAction';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  useFetchTmdbTitleQuery,
  useLazyFetchTmdbSeasonQuery,
  type TmdbMediaType,
  type TmdbSeasonSummary,
} from '@/redux/api';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  lookupSelectionChanged,
  patchForm,
  tmdbSeasonSelected,
} from '@/redux/slices/mediaModalSlice';
import { useOwnSettings } from '@/lib/useOwnSettings';

const WHOLE_SHOW = 0;

interface TmdbSeasonSelectProps {
  // Null until a TMDB show is picked.
  showId: number | null;
  mediaType: TmdbMediaType;
  onError: (error: unknown) => void;
}

function isAbortError(error: unknown): boolean {
  return (
    !!error &&
    typeof error === 'object' &&
    'name' in error &&
    (error as { name: string }).name === 'AbortError'
  );
}

function seasonLabel(season: Pick<TmdbSeasonSummary, 'name' | 'air_date'>): string {
  return season.air_date ? `${season.name} (${season.air_date.slice(0, 4)})` : season.name;
}

// Season picker for TMDB shows; choosing a season swaps in that season's poster and details.
export function TmdbSeasonSelect({ showId, mediaType, onError }: TmdbSeasonSelectProps) {
  const dispatch = useAppDispatch();
  const t = useT();
  const seasonNumber = useAppSelector((state) => state.mediaModal.form.seasonNumber);
  const title = useAppSelector((state) => state.mediaModal.form.title);
  const seasonName = useAppSelector((state) => state.mediaModal.form.seasonName);
  const hideSeasonName = useAppSelector((state) => state.mediaModal.form.hideSeasonName);
  const { title_language: language } = useOwnSettings();
  const showQuery = useFetchTmdbTitleQuery(
    showId == null ? skipToken : { id: showId, mediaType, language },
  );
  const show = showQuery.data;
  const [fetchSeason, seasonState] = useLazyFetchTmdbSeasonQuery();
  const [pendingSeason, setPendingSeason] = useState<number | null>(null);
  const requestIdRef = useRef(0);
  const requestRef = useRef<ReturnType<typeof fetchSeason> | null>(null);

  useEffect(() => {
    if (showQuery.error) onError(showQuery.error);
  }, [showQuery.error, onError]);

  useEffect(
    () => () => {
      requestIdRef.current += 1;
      requestRef.current?.abort();
    },
    [],
  );

  const seasons = show?.seasons ?? [];
  // Keeps a saved season selectable while the list loads or if TMDB no longer lists it.
  const options =
    seasonNumber != null && !seasons.some((s) => s.season_number === seasonNumber)
      ? [
          ...seasons,
          {
            season_number: seasonNumber,
            name: seasonName || t('modal.seasonNumber', { number: seasonNumber }),
            air_date: null,
          },
        ]
      : seasons;

  const handleChange = async (value: number) => {
    if (!show || showId == null) return;
    const requestId = ++requestIdRef.current;
    requestRef.current?.abort();
    requestRef.current = null;
    // Keeps a renamed show's title, so the seasons stay together.
    const name = title.trim() ? title : show.name;

    if (value === WHOLE_SHOW) {
      setPendingSeason(null);
      dispatch(tmdbSeasonSelected({ show, season: null }));
      dispatch(lookupSelectionChanged({ name, loading: false }));
      return;
    }

    setPendingSeason(value);
    dispatch(lookupSelectionChanged({ name, loading: true }));
    const request = fetchSeason({ showId, seasonNumber: value, language });
    requestRef.current = request;
    try {
      const season = await request.unwrap();
      if (requestId === requestIdRef.current) dispatch(tmdbSeasonSelected({ show, season }));
    } catch (error) {
      if (isAbortError(error)) return;
      if (requestId === requestIdRef.current) onError(error);
    } finally {
      if (requestId === requestIdRef.current) {
        setPendingSeason(null);
        requestRef.current = null;
        dispatch(lookupSelectionChanged({ name, loading: false }));
      }
    }
  };

  const isLoading = showQuery.isFetching || seasonState.isFetching;

  // Without a linked show there is nothing to pick.
  if (showId == null && seasonNumber == null) return null;

  return (
    <TextField
      select
      size="small"
      label={t('modal.season')}
      value={pendingSeason ?? seasonNumber ?? WHOLE_SHOW}
      onChange={(event) => void handleChange(Number(event.target.value))}
      disabled={!show}
      sx={{
        width: { xs: '100%', sm: 208 },
        flexShrink: 0,
        '& .MuiOutlinedInput-root': { pr: 0 },
        // Room for the arrow, the season name button and the spinner.
        '& .MuiSelect-select.MuiSelect-select': { pr: isLoading ? 12 : seasonNumber != null ? 9 : 4 },
      }}
      slotProps={{
        select: {
          renderValue: (value) =>
            options.find((season) => season.season_number === value)?.name ?? t('modal.entireShow'),
        },
        input: {
          endAdornment: (
            <>
              {isLoading && (
                <FieldAction right={FIELD_SPINNER_RIGHT_PX}>
                  <CircularProgress size={16} thickness={5} color="inherit" />
                </FieldAction>
              )}
              {seasonNumber != null && (
                <FieldAction>
                  <IconButton
                    size="small"
                    edge="end"
                    aria-label={
                      hideSeasonName ? t('modal.showSeasonNameAria') : t('modal.hideSeasonNameAria')
                    }
                    aria-pressed={hideSeasonName}
                    title={hideSeasonName ? t('modal.seasonNameHidden') : t('modal.hideSeasonName')}
                    onClick={() => dispatch(patchForm({ hideSeasonName: !hideSeasonName }))}
                    sx={{ color: hideSeasonName ? palette.primary : 'text.secondary' }}
                  >
                    {hideSeasonName ? (
                      <VisibilityOffIcon fontSize="small" />
                    ) : (
                      <VisibilityIcon fontSize="small" />
                    )}
                  </IconButton>
                </FieldAction>
              )}
            </>
          ),
        },
      }}
    >
      <MenuItem value={WHOLE_SHOW}>
        <em>{t('modal.entireShow')}</em>
      </MenuItem>
      {options.map((season) => (
        <MenuItem key={season.season_number} value={season.season_number}>
          {seasonLabel(season)}
        </MenuItem>
      ))}
    </TextField>
  );
}

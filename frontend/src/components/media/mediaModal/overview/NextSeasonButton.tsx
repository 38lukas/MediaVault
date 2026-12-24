'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import { useT } from '@/i18n';
import { AddIcon } from '@/lib/icons';
import {
  useGetMediaEntriesQuery,
  useLazyFetchTmdbSeasonQuery,
  useLazyFetchTmdbTitleQuery,
} from '@/redux/api';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  lookupSelectionChanged,
  openCreateMediaModal,
  patchForm,
  setMediaType,
  tmdbSeasonSelected,
} from '@/redux/slices/mediaModalSlice';
import type { MediaItem } from '@/types/media';
import { toDateKey } from '@/utils/calendar';
import { parseTmdbShowId } from '../constants';
import { useOwnSettings } from '@/lib/useOwnSettings';

interface NextSeason {
  item: MediaItem;
  mediaType: 'Series' | 'Anime';
  showId: number;
  season: number;
}

// The season after a watched one, or null if there is none to start.
function nextSeasonOf(item: MediaItem | null): NextSeason | null {
  if (!item || item.status !== 'Watched' || item.season_number == null) return null;
  if (item.media_type !== 'Series' && item.media_type !== 'Anime') return null;
  const showId = parseTmdbShowId(item.external_id ?? '');
  // number_of_seasons counts the whole show, also on season entries.
  if (showId == null || item.season_number >= (item.number_of_seasons ?? 0)) return null;
  return { item, mediaType: item.media_type, showId, season: item.season_number + 1 };
}

// Offers the next season of a watched one; hidden with unsaved changes, in friend view, or if already added.
export function NextSeasonButton() {
  const readOnly = useAppSelector((state) => Boolean(state.auth.viewingAs));
  const item = useAppSelector((state) => state.mediaModal.editingItem);
  const unsaved = useAppSelector(
    ({ mediaModal: { form, openedForm } }) => JSON.stringify(form) !== JSON.stringify(openedForm),
  );
  const next = readOnly ? null : nextSeasonOf(item);
  const { data: entries } = useGetMediaEntriesQuery(undefined, { skip: !next });

  if (!next || unsaved || !entries) return null;
  const externalId = `tmdb_tv_${next.showId}_s${next.season}`;
  if (entries.some((entry) => entry.external_id === externalId)) return null;
  return <StartSeason key={externalId} {...next} />;
}

// Loads the season and swaps the modal to a prefilled new entry; unmounting drops a running lookup.
function StartSeason({ item, mediaType, showId, season }: NextSeason) {
  const dispatch = useAppDispatch();
  const t = useT();
  const [fetchShow] = useLazyFetchTmdbTitleQuery();
  const [fetchSeason] = useLazyFetchTmdbSeasonQuery();
  const { title_language: language } = useOwnSettings();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const start = async (event: MouseEvent<HTMLButtonElement>) => {
    if (loading) return;
    const scroller = event.currentTarget.closest('.MuiDialogContent-root');
    setLoading(true);
    setError(null);
    try {
      const [showData, seasonData] = await Promise.all([
        fetchShow({ id: showId, mediaType, language }, true).unwrap(),
        fetchSeason({ showId, seasonNumber: season, language }, true).unwrap(),
      ]);
      if (!mounted.current) return;
      dispatch(openCreateMediaModal());
      dispatch(setMediaType(mediaType));
      dispatch(tmdbSeasonSelected({ show: showData, season: seasonData }));
      dispatch(
        patchForm({
          status: 'Watching',
          startedAt: toDateKey(new Date()),
          hideSeasonName: item.hide_season_name ?? false,
        }),
      );
      // Keeps a renamed show's title, so the seasons stay together.
      dispatch(lookupSelectionChanged({ name: item.title, loading: false }));
      scroller?.scrollTo(0, 0);
    } catch (err) {
      if (!mounted.current) return;
      const notFound = (err as { status?: unknown } | null)?.status === 404;
      setError(t(notFound ? 'nextSeason.notFound' : 'nextSeason.failed', { number: season }));
      setLoading(false);
    }
  };

  return (
    <Box>
      {/* Above the button, so it is not below the fold on phones. */}
      {error && (
        <Typography role="alert" variant="body2" color="error" sx={{ mb: 1 }}>
          {error}
        </Typography>
      )}
      <Button
        variant="outlined"
        size="small"
        onClick={(event) => void start(event)}
        aria-disabled={loading}
        startIcon={
          loading ? <CircularProgress size={16} thickness={5} color="inherit" /> : <AddIcon />
        }
        sx={{ borderRadius: 999, px: 2, minHeight: { xs: 40, sm: 34 } }}
      >
        {loading
          ? t('nextSeason.loading', { number: season })
          : t('nextSeason.start', { number: season })}
      </Button>
    </Box>
  );
}

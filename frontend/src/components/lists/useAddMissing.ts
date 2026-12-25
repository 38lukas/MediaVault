import { useEffect, useRef, useState } from 'react';
import { useT } from '@/i18n';
import { useOwnSettings } from '@/lib/useOwnSettings';
import {
  useLazyFetchIgdbGameQuery,
  useLazyFetchOpenLibraryBookQuery,
  useLazyFetchTmdbSeasonQuery,
  useLazyFetchTmdbTitleQuery,
  type TmdbMediaType,
} from '@/redux/api';
import { useAppDispatch } from '@/redux/hooks';
import {
  igdbGameLoaded,
  lookupSelectionChanged,
  openCreateMediaModal,
  openLibraryBookLoaded,
  patchForm,
  setFetchError,
  setMediaType,
  tmdbSeasonSelected,
} from '@/redux/slices/mediaModalSlice';
import type { ListTitle } from '@/types/lists';
import {
  getCoverProvider,
  parseIgdbExternalId,
  parseTmdbExternalId,
} from '@/components/media/mediaModal/constants';
import { coverFetchErrorMessage } from '@/components/media/mediaModal/coverFetchError';

// Opens the dialog for a new entry with a list's missing title filled in. Without its details (nothing found,
// no connection) it opens with what the list knows. Returns the id that is being loaded, too.
export function useAddMissing() {
  const dispatch = useAppDispatch();
  const t = useT();
  const { title_language: language } = useOwnSettings();
  const [fetchGame] = useLazyFetchIgdbGameQuery();
  const [fetchTitle] = useLazyFetchTmdbTitleQuery();
  const [fetchSeason] = useLazyFetchTmdbSeasonQuery();
  const [fetchBook] = useLazyFetchOpenLibraryBookQuery();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = async ({ external_id: id, media_type: type }: ListTitle) => {
    const provider = getCoverProvider(type);
    if (provider === 'IGDB') {
      const game = parseIgdbExternalId(id);
      if (game == null) return null;
      const result = await fetchGame(game, true).unwrap();
      return { name: result.name, action: igdbGameLoaded(result) };
    }
    if (provider === 'TMDB') {
      const ids = parseTmdbExternalId(id, type);
      if (!ids) return null;
      const mediaType = type as TmdbMediaType;
      const [show, season] = await Promise.all([
        fetchTitle({ id: ids.id, mediaType, language }, true).unwrap(),
        ids.seasonNumber == null
          ? null
          : fetchSeason({ showId: ids.id, seasonNumber: ids.seasonNumber, language }, true).unwrap(),
      ]);
      return { name: show.name, action: tmdbSeasonSelected({ show, season }) };
    }
    const book = /^openlibrary_(.+)$/.exec(id)?.[1];
    if (!book) return null;
    const result = await fetchBook(book, true).unwrap();
    return { name: result.name, action: openLibraryBookLoaded(result) };
  };

  const addMissing = async (missing: ListTitle) => {
    if (loadingId) return;
    setLoadingId(missing.external_id);
    let details: Awaited<ReturnType<typeof load>> = null;
    let error: string | null = null;
    try {
      details = await load(missing);
    } catch (failure) {
      error = coverFetchErrorMessage(failure, getCoverProvider(missing.media_type), t);
    }
    if (!mounted.current) return;
    setLoadingId(null);
    dispatch(openCreateMediaModal());
    dispatch(setMediaType(missing.media_type));
    if (details) dispatch(details.action);
    else dispatch(patchForm({ title: missing.title, posterUrl: missing.poster_path ?? '' }));
    // The id connects the entry with its place in the list.
    dispatch(patchForm({ externalId: missing.external_id }));
    // Marks the title as picked, so it does not start a search.
    dispatch(lookupSelectionChanged({ name: details ? details.name : missing.title, loading: false }));
    if (error) dispatch(setFetchError(error));
  };

  return { addMissing, loadingId };
}

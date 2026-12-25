import { useEffect, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { getCoverProvider } from '@/components/media/mediaModal/constants';
import { useOwnSettings } from '@/lib/useOwnSettings';
import {
  useSearchIgdbGamesQuery,
  useSearchOpenLibraryBooksQuery,
  useSearchTmdbTitlesQuery,
  type TmdbMediaType,
} from '@/redux/api';
import type { ListTitle } from '@/types/lists';
import type { MediaType } from '@/types/media';

const DEBOUNCE_MS = 400;

export interface CatalogTitle extends ListTitle {
  year: number | null;
  // Set for shows, whose seasons can be picked one by one.
  showId: number | null;
}

const yearOf = (date: string | null) => (date ? Number(date.slice(0, 4)) : null);

// Titles of one media type from IGDB, TMDB or Open Library while the query is being typed.
export function useCatalogSearch(query: string, mediaType: MediaType) {
  const { title_language: language } = useOwnSettings();
  const provider = getCoverProvider(mediaType);
  const typed = query.trim();
  const [name, setName] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => setName(typed), DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [typed]);

  const ask = name && typed ? name : null;
  const games = useSearchIgdbGamesQuery(ask && provider === 'IGDB' ? ask : skipToken);
  const books = useSearchOpenLibraryBooksQuery(ask && provider === 'Open Library' ? ask : skipToken);
  const titles = useSearchTmdbTitlesQuery(
    ask && provider === 'TMDB' ? { name: ask, mediaType: mediaType as TmdbMediaType, language } : skipToken,
  );
  const request = provider === 'IGDB' ? games : provider === 'TMDB' ? titles : books;

  const base = (id: string, result: { name: string; poster_path: string | null }) => ({
    external_id: id,
    title: result.name,
    media_type: mediaType,
    poster_path: result.poster_path,
    showId: null,
  });
  let results: CatalogTitle[] = [];
  if (provider === 'IGDB') {
    results = (games.data ?? []).map((game) => ({
      ...base(`igdb_${game.id}`, game),
      year: game.first_release_date ? new Date(game.first_release_date * 1000).getUTCFullYear() : null,
    }));
  } else if (provider === 'TMDB') {
    const isMovie = mediaType === 'Movie';
    results = (titles.data ?? []).map((title) => ({
      ...base(`tmdb_${isMovie ? 'movie' : 'tv'}_${title.id}`, title),
      year: yearOf(title.release_date),
      showId: isMovie ? null : title.id,
    }));
  } else {
    results = (books.data ?? []).map((book) => ({
      ...base(`openlibrary_${book.id}`, book),
      year: book.first_publish_year,
    }));
  }

  return {
    provider,
    // Earlier results stay visible until the new ones arrive.
    results: ask ? results : [],
    searching: typed !== '' && (typed !== name || request.isFetching),
    error: ask && !request.isFetching ? request.error : undefined,
  };
}

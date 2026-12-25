import { mediaApi } from './baseApi';
import type { TitleLanguage } from '@/types/media';
import type {
  IgdbGameLookup,
  IgdbGameSearchResult,
  OpenLibraryBookLookup,
  OpenLibraryBookSearchResult,
  TmdbLookup,
  TmdbMediaType,
  TmdbSearchResult,
  TmdbSeasonLookup,
} from '@/types/lookups';

// External cover lookup endpoints (IGDB / TMDB / OpenLibrary).
export const coversEndpoints = mediaApi.injectEndpoints({
  endpoints: (builder) => ({
    fetchIgdbCover: builder.query<IgdbGameLookup, string>({
      query: (name) => ({ url: '/igdb/cover', params: { name } }),
    }),

    searchIgdbGames: builder.query<IgdbGameSearchResult[], string>({
      query: (name) => ({ url: '/igdb/search', params: { name } }),
    }),

    fetchIgdbGame: builder.query<IgdbGameLookup, number>({
      query: (id) => `/igdb/games/${id}`,
    }),

    fetchTmdbCover: builder.query<TmdbLookup, { name: string; mediaType: TmdbMediaType }>({
      query: ({ name, mediaType }) => ({
        url: '/tmdb/cover',
        params: { name, media_type: mediaType },
      }),
    }),

    searchTmdbTitles: builder.query<
      TmdbSearchResult[],
      { name: string; mediaType: TmdbMediaType; language: TitleLanguage }
    >({
      query: ({ name, mediaType, language }) => ({
        url: '/tmdb/search',
        params: { name, media_type: mediaType, language },
      }),
    }),

    fetchTmdbTitle: builder.query<TmdbLookup, { id: number; mediaType: TmdbMediaType; language: TitleLanguage }>({
      query: ({ id, mediaType, language }) => ({
        url: `/tmdb/titles/${id}`,
        params: { media_type: mediaType, language },
      }),
    }),

    fetchTmdbSeason: builder.query<
      TmdbSeasonLookup,
      { showId: number; seasonNumber: number; language: TitleLanguage }
    >({
      query: ({ showId, seasonNumber, language }) => ({
        url: `/tmdb/titles/${showId}/seasons/${seasonNumber}`,
        params: { language },
      }),
    }),

    fetchOpenLibraryCover: builder.query<OpenLibraryBookLookup, string>({
      query: (name) => ({ url: '/openlibrary/cover', params: { name } }),
    }),

    searchOpenLibraryBooks: builder.query<OpenLibraryBookSearchResult[], string>({
      query: (name) => ({ url: '/openlibrary/search', params: { name } }),
    }),

    fetchOpenLibraryBook: builder.query<OpenLibraryBookLookup, string>({
      query: (id) => `/openlibrary/books/${encodeURIComponent(id)}`,
    }),
  }),
});

export const {
  useLazyFetchIgdbCoverQuery,
  useSearchIgdbGamesQuery,
  useLazySearchIgdbGamesQuery,
  useLazyFetchIgdbGameQuery,
  useLazyFetchTmdbCoverQuery,
  useSearchTmdbTitlesQuery,
  useLazySearchTmdbTitlesQuery,
  useLazyFetchTmdbTitleQuery,
  useFetchTmdbTitleQuery,
  useLazyFetchTmdbSeasonQuery,
  useLazyFetchOpenLibraryCoverQuery,
  useSearchOpenLibraryBooksQuery,
  useLazySearchOpenLibraryBooksQuery,
  useLazyFetchOpenLibraryBookQuery,
} = coversEndpoints;

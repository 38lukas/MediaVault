import { isGameType, type MediaType } from '@/types/media';

export const sanitizeIntegerInput = (value: string) => value.replace(/\D/g, '');

export type CoverProvider = 'IGDB' | 'TMDB' | 'Open Library';

// Cover provider by media type (IGDB, TMDB, or Open Library).
export function getCoverProvider(mediaType: MediaType): CoverProvider {
  if (isGameType(mediaType)) return 'IGDB';
  return mediaType === 'Book' ? 'Open Library' : 'TMDB';
}

// Parses a bare IGDB id or igdb_<id> string into a numeric game id.
export function parseIgdbExternalId(value: string): number | null {
  const match = value.trim().match(/^(?:igdb_)?(\d+)$/i);
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

// Parses a bare TMDB id, tmdb_movie_<id> (movies) or tmdb_tv_<id>[_s<n>] (shows).
export function parseTmdbExternalId(
  value: string,
  mediaType: MediaType,
): { id: number; seasonNumber: number | null } | null {
  const pattern =
    mediaType === 'Movie' ? /^(?:tmdb_movie_)?(\d+)$/i : /^(?:tmdb_tv_)?(\d+)(?:_s(\d+))?$/i;
  const match = value.trim().match(pattern);
  if (!match) return null;
  const id = Number(match[1]);
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  const seasonNumber = match[2] == null ? null : Number(match[2]);
  return { id, seasonNumber: seasonNumber != null && seasonNumber > 0 ? seasonNumber : null };
}

// True for ids from IGDB / TMDB / Open Library that other users' entries can share.
export function isMatchableExternalId(externalId: string): boolean {
  return /^(igdb|tmdb|openlibrary)_/.test(externalId.trim());
}

// Parses tmdb_tv_<id> or a season id like tmdb_tv_<id>_s<n> into the TMDB show id.
export function parseTmdbShowId(externalId: string): number | null {
  const match = externalId.trim().match(/^tmdb_tv_(\d+)(?:_s\d+)?$/);
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

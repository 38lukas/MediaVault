'use client';

import { useT } from '@/i18n';
import { useOwnSettings } from '@/lib/useOwnSettings';
import {
  useLazyFetchTmdbTitleQuery,
  useLazySearchTmdbTitlesQuery,
  type TmdbLookup,
  type TmdbMediaType,
} from '@/redux/api';
import { TitleSearch, type TitleSearchProps } from './TitleSearch';

// Search field for movies and shows from TMDB.
export function TmdbTitleSearch({
  mediaType,
  onTitleLoaded,
  ...props
}: TitleSearchProps & { mediaType: TmdbMediaType; onTitleLoaded: (result: TmdbLookup) => void }) {
  const t = useT();
  const { title_language: language } = useOwnSettings();
  const [searchTitles] = useLazySearchTmdbTitlesQuery();
  const [fetchTitle] = useLazyFetchTmdbTitleQuery();
  return (
    <TitleSearch
      {...props}
      provider="TMDB"
      noResultsText={t(mediaType === 'Movie' ? 'modal.search.noMovies' : 'modal.search.noShows')}
      search={(name) => searchTitles({ name, mediaType, language }, true)}
      load={({ id }) => fetchTitle({ id, mediaType, language })}
      onLoaded={onTitleLoaded}
      yearOf={(result) => result.release_date?.slice(0, 4) ?? null}
    />
  );
}

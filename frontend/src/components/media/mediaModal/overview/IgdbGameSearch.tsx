'use client';

import { useT } from '@/i18n';
import { useLazyFetchIgdbGameQuery, useLazySearchIgdbGamesQuery, type IgdbGameLookup } from '@/redux/api';
import { TitleSearch, type TitleSearchProps } from './TitleSearch';

// Search field for games from IGDB.
export function IgdbGameSearch({
  onGameLoaded,
  ...props
}: TitleSearchProps & { onGameLoaded: (game: IgdbGameLookup) => void }) {
  const t = useT();
  const [searchGames] = useLazySearchIgdbGamesQuery();
  const [fetchGame] = useLazyFetchIgdbGameQuery();
  return (
    <TitleSearch
      {...props}
      provider="IGDB"
      noResultsText={t('modal.search.noGames')}
      search={(name) => searchGames(name, true)}
      load={({ id }) => fetchGame(id)}
      onLoaded={onGameLoaded}
      yearOf={({ first_release_date: date }) => (date == null ? null : new Date(date * 1000).getUTCFullYear())}
    />
  );
}

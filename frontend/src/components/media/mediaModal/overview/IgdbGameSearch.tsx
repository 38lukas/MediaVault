'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Autocomplete,
  CircularProgress,
  TextField,
} from '@mui/material';
import { FieldAction, FIELD_SPINNER_RIGHT_PX } from './FieldAction';
import {
  useLazyFetchIgdbGameQuery,
  useLazySearchIgdbGamesQuery,
  type IgdbGameLookup,
  type IgdbGameSearchResult,
} from '@/redux/api';
import { useT } from '@/i18n';
import { coverFetchErrorMessage } from '../coverFetchError';
import { SearchFailed } from './SearchFailed';

const SEARCH_DEBOUNCE_MS = 400;
// Listbox padding is 8px on each end; a single-line option is 36px.
const VISIBLE_RESULT_ROWS = 5;
const LISTBOX_MAX_HEIGHT = 16 + 36 * VISIBLE_RESULT_ROWS;

interface IgdbGameSearchProps {
  open: boolean;
  title: string;
  skipSearchForTitle?: string;
  // Extra field styles, e.g. room for a FieldAction button.
  fieldSx?: object;
  onTitleChange: (title: string, hadSelection: boolean) => void;
  onSelectionChange: (game: IgdbGameSearchResult | null, loading: boolean) => void;
  onGameLoaded: (game: IgdbGameLookup) => void;
  // Loading the picked title failed; a failed search shows in the dropdown.
  onError: (error: unknown) => void;
  // Extra control shown inside the input on the right (e.g. the rename toggle).
  titleAction?: ReactNode;
}

function formatReleaseYear(timestamp: number): string {
  return String(new Date(timestamp * 1000).getUTCFullYear());
}

// Debounced IGDB title autocomplete that loads full game details on select.
export function IgdbGameSearch({
  open,
  title,
  skipSearchForTitle,
  fieldSx,
  onTitleChange,
  onSelectionChange,
  onGameLoaded,
  onError,
  titleAction,
}: IgdbGameSearchProps) {
  const t = useT();
  const [searchGames] = useLazySearchIgdbGamesQuery();
  const [fetchGame, gameState] = useLazyFetchIgdbGameQuery();
  const [results, setResults] = useState<IgdbGameSearchResult[]>([]);
  const [selectedGame, setSelectedGame] = useState<IgdbGameSearchResult | null>(null);
  // From the first keystroke on, so waiting never looks like "nothing found".
  const [isSearching, setIsSearching] = useState(false);
  const [searchedQuery, setSearchedQuery] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<unknown>(null);
  const searchRequestIdRef = useRef(0);
  const detailRequestIdRef = useRef(0);
  const detailRequestRef = useRef<ReturnType<typeof fetchGame> | null>(null);

  useEffect(() => {
    if (!open || selectedGame) return;

    const query = title.trim();
    if (
      !query ||
      (skipSearchForTitle && query.toLowerCase() === skipSearchForTitle.trim().toLowerCase())
    ) {
      return;
    }

    const requestId = ++searchRequestIdRef.current;
    let request: ReturnType<typeof searchGames> | undefined;
    const timer = window.setTimeout(() => {
      setIsSearching(true);
      request = searchGames(query, true);
      void request
        .unwrap()
        .then((matches) => {
          if (requestId !== searchRequestIdRef.current) return;
          setResults(matches);
          setSearchedQuery(query);
          setSearchError(null);
        })
        .catch((error: unknown) => {
          if (
            requestId !== searchRequestIdRef.current ||
            (error && typeof error === 'object' && 'name' in error &&
              (error as { name: string }).name === 'AbortError')
          ) {
            return;
          }
          setResults([]);
          setSearchError(error);
        })
        .finally(() => {
          if (requestId === searchRequestIdRef.current) setIsSearching(false);
        });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      searchRequestIdRef.current += 1;
      request?.abort();
    };
  }, [open, title, selectedGame, skipSearchForTitle, searchGames]);

  // Details that arrive after the field is gone must not end up in whatever is open by then.
  useEffect(
    () => () => {
      detailRequestIdRef.current += 1;
      detailRequestRef.current?.abort();
    },
    [],
  );

  const handleSelect = async (game: IgdbGameSearchResult | null) => {
    if (!game) return;

    const requestId = ++detailRequestIdRef.current;
    detailRequestRef.current?.abort();
    setSelectedGame(game);
    setResults([]);
    onSelectionChange(game, true);

    const request = fetchGame(game.id);
    detailRequestRef.current = request;
    try {
      const result = await request.unwrap();
      if (requestId === detailRequestIdRef.current) onGameLoaded(result);
    } catch (error) {
      if (
        error && typeof error === 'object' && 'name' in error &&
        (error as { name: string }).name === 'AbortError'
      ) {
        return;
      }
      if (requestId === detailRequestIdRef.current) onError(error);
    } finally {
      if (requestId === detailRequestIdRef.current) {
        onSelectionChange(game, false);
        detailRequestRef.current = null;
      }
    }
  };

  return (
    <Autocomplete
      size="small"
      options={selectedGame ? [selectedGame] : results}
      value={selectedGame}
      inputValue={title}
      getOptionLabel={(option) =>
        option.first_release_date == null
          ? option.name
          : `${option.name} (${formatReleaseYear(option.first_release_date)})`
      }
      getOptionKey={(option) => option.id}
      isOptionEqualToValue={(option, value) => option.id === value.id}
      filterOptions={(options) => options}
      slotProps={{ listbox: { sx: { maxHeight: LISTBOX_MAX_HEIGHT, '& .MuiAutocomplete-option': { overflowWrap: 'anywhere' } } } }}
      loading={isSearching}
      loadingText={t('modal.search.searching')}
      noOptionsText={
        searchError ? (
          <SearchFailed text={coverFetchErrorMessage(searchError, 'IGDB', t)} />
        ) : title.trim() !== searchedQuery
          ? t('modal.search.typeToSearch')
          : t('modal.search.noGames')
      }
      onInputChange={(_event, value, reason) => {
        if (reason !== 'input' && reason !== 'clear') return;

        const hadSelection = selectedGame !== null;
        detailRequestIdRef.current += 1;
        detailRequestRef.current?.abort();
        detailRequestRef.current = null;
        setSelectedGame(null);
        setSearchError(null);
        const query = value.trim().toLowerCase();
        const willSearch = query !== '' && query !== skipSearchForTitle?.trim().toLowerCase();
        // Earlier results stay visible until the new ones arrive.
        if (!willSearch) setResults([]);
        setIsSearching(willSearch);
        onSelectionChange(null, false);
        onTitleChange(value, hadSelection);
      }}
      onChange={(_event, game) => void handleSelect(game)}
      renderInput={(params) => (
        <TextField
          {...params}
          required
          label={t('modal.title')}
          fullWidth
          sx={fieldSx}
          slotProps={{
            ...params.slotProps,
            input: {
              ...params.slotProps.input,
              endAdornment: (
                <>
                  {(isSearching || gameState.isFetching) && (
                    <FieldAction right={FIELD_SPINNER_RIGHT_PX}>
                      <CircularProgress size={16} thickness={5} color="inherit" />
                    </FieldAction>
                  )}
                  {titleAction}
                  {params.slotProps.input.endAdornment}
                </>
              ),
            },
          }}
        />
      )}
    />
  );
}

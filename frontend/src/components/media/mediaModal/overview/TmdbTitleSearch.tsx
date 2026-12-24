'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Autocomplete,
  CircularProgress,
  TextField,
} from '@mui/material';
import { FieldAction, FIELD_SPINNER_RIGHT_PX } from './FieldAction';
import {
  useLazyFetchTmdbTitleQuery,
  useLazySearchTmdbTitlesQuery,
  type TmdbLookup,
  type TmdbMediaType,
  type TmdbSearchResult,
} from '@/redux/api';
import { useT } from '@/i18n';
import { coverFetchErrorMessage } from '../coverFetchError';
import { SearchFailed } from './SearchFailed';
import { useOwnSettings } from '@/lib/useOwnSettings';

const SEARCH_DEBOUNCE_MS = 400;
// Listbox padding is 8px on each end; a single-line option is 36px.
const VISIBLE_RESULT_ROWS = 5;
const LISTBOX_MAX_HEIGHT = 16 + 36 * VISIBLE_RESULT_ROWS;

interface TmdbTitleSearchProps {
  open: boolean;
  title: string;
  mediaType: TmdbMediaType;
  skipSearchForTitle?: string;
  // Extra field styles, e.g. room for a FieldAction button.
  fieldSx?: object;
  onTitleChange: (title: string, hadSelection: boolean) => void;
  onSelectionChange: (result: TmdbSearchResult | null, loading: boolean) => void;
  onTitleLoaded: (result: TmdbLookup) => void;
  // Loading the picked title failed; a failed search shows in the dropdown.
  onError: (error: unknown) => void;
  // Extra control shown inside the input on the right (e.g. the rename toggle).
  titleAction?: ReactNode;
}

function isAbortError(error: unknown): boolean {
  return (
    !!error &&
    typeof error === 'object' &&
    'name' in error &&
    (error as { name: string }).name === 'AbortError'
  );
}

// Debounced TMDB movie / show autocomplete that loads poster and details on select.
export function TmdbTitleSearch({
  open,
  title,
  mediaType,
  skipSearchForTitle,
  fieldSx,
  onTitleChange,
  onSelectionChange,
  onTitleLoaded,
  onError,
  titleAction,
}: TmdbTitleSearchProps) {
  const t = useT();
  const [searchTitles] = useLazySearchTmdbTitlesQuery();
  const [fetchTitle, titleState] = useLazyFetchTmdbTitleQuery();
  const { title_language: language } = useOwnSettings();
  const [results, setResults] = useState<TmdbSearchResult[]>([]);
  const [selected, setSelected] = useState<TmdbSearchResult | null>(null);
  // From the first keystroke on, so waiting never looks like "nothing found".
  const [isSearching, setIsSearching] = useState(false);
  const [searchedQuery, setSearchedQuery] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<unknown>(null);
  const searchRequestIdRef = useRef(0);
  const detailRequestIdRef = useRef(0);
  const detailRequestRef = useRef<ReturnType<typeof fetchTitle> | null>(null);

  useEffect(() => {
    if (!open || selected) return;

    const query = title.trim();
    if (
      !query ||
      (skipSearchForTitle && query.toLowerCase() === skipSearchForTitle.trim().toLowerCase())
    ) {
      return;
    }

    const requestId = ++searchRequestIdRef.current;
    let request: ReturnType<typeof searchTitles> | undefined;
    const timer = window.setTimeout(() => {
      setIsSearching(true);
      request = searchTitles({ name: query, mediaType, language }, true);
      void request
        .unwrap()
        .then((matches) => {
          if (requestId !== searchRequestIdRef.current) return;
          setResults(matches);
          setSearchedQuery(query);
          setSearchError(null);
        })
        .catch((error: unknown) => {
          if (requestId !== searchRequestIdRef.current || isAbortError(error)) return;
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
  }, [open, title, mediaType, language, selected, skipSearchForTitle, searchTitles]);

  // Details that arrive after the field is gone must not end up in whatever is open by then.
  useEffect(
    () => () => {
      detailRequestIdRef.current += 1;
      detailRequestRef.current?.abort();
    },
    [],
  );

  const handleSelect = async (result: TmdbSearchResult | null) => {
    if (!result) return;

    const requestId = ++detailRequestIdRef.current;
    detailRequestRef.current?.abort();
    setSelected(result);
    setResults([]);
    onSelectionChange(result, true);

    const request = fetchTitle({ id: result.id, mediaType, language });
    detailRequestRef.current = request;
    try {
      const details = await request.unwrap();
      if (requestId === detailRequestIdRef.current) onTitleLoaded(details);
    } catch (error) {
      if (isAbortError(error)) return;
      if (requestId === detailRequestIdRef.current) onError(error);
    } finally {
      if (requestId === detailRequestIdRef.current) {
        onSelectionChange(result, false);
        detailRequestRef.current = null;
      }
    }
  };

  return (
    <Autocomplete
      size="small"
      options={selected ? [selected] : results}
      value={selected}
      inputValue={title}
      getOptionLabel={(option) =>
        option.release_date
          ? `${option.name} (${option.release_date.slice(0, 4)})`
          : option.name
      }
      getOptionKey={(option) => option.id}
      isOptionEqualToValue={(option, value) => option.id === value.id}
      filterOptions={(options) => options}
      slotProps={{ listbox: { sx: { maxHeight: LISTBOX_MAX_HEIGHT, '& .MuiAutocomplete-option': { overflowWrap: 'anywhere' } } } }}
      loading={isSearching}
      loadingText={t('modal.search.searching')}
      noOptionsText={
        searchError ? (
          <SearchFailed text={coverFetchErrorMessage(searchError, 'TMDB', t)} />
        ) : title.trim() !== searchedQuery
          ? t('modal.search.typeToSearch')
          : mediaType === 'Movie'
            ? t('modal.search.noMovies')
            : t('modal.search.noShows')
      }
      onInputChange={(_event, value, reason) => {
        if (reason !== 'input' && reason !== 'clear') return;

        const hadSelection = selected !== null;
        detailRequestIdRef.current += 1;
        detailRequestRef.current?.abort();
        detailRequestRef.current = null;
        setSelected(null);
        setSearchError(null);
        const query = value.trim().toLowerCase();
        const willSearch = query !== '' && query !== skipSearchForTitle?.trim().toLowerCase();
        // Earlier results stay visible until the new ones arrive.
        if (!willSearch) setResults([]);
        setIsSearching(willSearch);
        onSelectionChange(null, false);
        onTitleChange(value, hadSelection);
      }}
      onChange={(_event, result) => void handleSelect(result)}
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
                  {(isSearching || titleState.isFetching) && (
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

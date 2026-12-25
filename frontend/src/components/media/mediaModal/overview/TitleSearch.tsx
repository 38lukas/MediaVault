'use client';

import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { Autocomplete, Box, CircularProgress, TextField, Typography } from '@mui/material';
import { EntryCover } from '@/components/journal/EntryCover';
import { useT } from '@/i18n';
import { fuzzyFilter } from '@/utils/fuzzySearch';
import type { CoverProvider } from '../constants';
import { coverFetchErrorMessage } from '../coverFetchError';
import { FieldAction, FIELD_SPINNER_RIGHT_PX } from './FieldAction';
import { SearchFailed } from './SearchFailed';

const SEARCH_DEBOUNCE_MS = 300;
const COVER_WIDTH = 34;

// What the search fields of all catalogues have in common for their parents.
export interface TitleSearchProps {
  open: boolean;
  title: string;
  skipSearchForTitle?: string;
  // Extra field styles, e.g. room for a FieldAction button.
  fieldSx?: object;
  onTitleChange: (title: string, hadSelection: boolean) => void;
  onSelectionChange: (result: { name: string } | null, loading: boolean) => void;
  // Loading the picked title failed; a failed search shows in the dropdown.
  onError: (error: unknown) => void;
  // Extra control shown inside the input on the right (e.g. the rename toggle).
  titleAction?: ReactNode;
}

interface Request<T> {
  unwrap: () => Promise<T>;
  abort: () => void;
}

interface CatalogueProps<Result, Details> extends TitleSearchProps {
  provider: CoverProvider;
  noResultsText: string;
  search: (query: string) => Request<Result[]>;
  load: (result: Result) => Request<Details>;
  onLoaded: (details: Details) => void;
  yearOf: (result: Result) => string | number | null;
}

function isAbortError(error: unknown): boolean {
  return (
    !!error &&
    typeof error === 'object' &&
    'name' in error &&
    (error as { name: string }).name === 'AbortError'
  );
}

// Debounced title autocomplete with small covers; picking a title loads its poster and details.
export function TitleSearch<
  Result extends { id: string | number; name: string; poster_path: string | null },
  Details,
>({
  open,
  title,
  skipSearchForTitle,
  fieldSx,
  onTitleChange,
  onSelectionChange,
  onError,
  titleAction,
  provider,
  noResultsText,
  search,
  load,
  onLoaded,
  yearOf,
}: CatalogueProps<Result, Details>) {
  const t = useT();
  const [results, setResults] = useState<Result[]>([]);
  const [selected, setSelected] = useState<Result | null>(null);
  // From the first keystroke on, so waiting never looks like "nothing found".
  const [isSearching, setIsSearching] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [searchedQuery, setSearchedQuery] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<unknown>(null);
  const searchRequestIdRef = useRef(0);
  const detailRequestIdRef = useRef(0);
  const detailRequestRef = useRef<Request<Details> | null>(null);
  const startSearch = useEffectEvent(search);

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
    let request: Request<Result[]> | undefined;
    const timer = window.setTimeout(() => {
      setIsSearching(true);
      request = startSearch(query);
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
  }, [open, title, selected, skipSearchForTitle]);

  // Details that arrive after the field is gone must not end up in whatever is open by then.
  useEffect(
    () => () => {
      detailRequestIdRef.current += 1;
      detailRequestRef.current?.abort();
    },
    [],
  );

  const handleSelect = async (result: Result | null) => {
    if (!result) return;

    const requestId = ++detailRequestIdRef.current;
    detailRequestRef.current?.abort();
    setSelected(result);
    setResults([]);
    setIsLoading(true);
    onSelectionChange(result, true);

    const request = load(result);
    detailRequestRef.current = request;
    try {
      const details = await request.unwrap();
      if (requestId === detailRequestIdRef.current) onLoaded(details);
    } catch (error) {
      if (isAbortError(error)) return;
      if (requestId === detailRequestIdRef.current) onError(error);
    } finally {
      if (requestId === detailRequestIdRef.current) {
        setIsLoading(false);
        onSelectionChange(result, false);
        detailRequestRef.current = null;
      }
    }
  };

  // Until the new results arrive, the earlier ones are narrowed down to what is typed by now.
  const options = selected
    ? [selected]
    : isSearching && title.trim() !== searchedQuery
      ? fuzzyFilter(results, title, (result) => result.name)
      : results;

  return (
    <Autocomplete
      size="small"
      options={options}
      value={selected}
      inputValue={title}
      getOptionLabel={(option) => option.name}
      getOptionKey={(option) => option.id}
      isOptionEqualToValue={(option, value) => option.id === value.id}
      filterOptions={(all) => all}
      // Enter takes the first match.
      autoHighlight
      slotProps={{
        listbox: { sx: { maxHeight: 'min(336px, 45dvh)', overscrollBehavior: 'contain' } },
        // Always below the field: it would otherwise jump above it depending on the number of results.
        popper: { modifiers: [{ name: 'flip', enabled: false }] },
      }}
      loading={isSearching}
      loadingText={t('modal.search.searching')}
      noOptionsText={
        searchError ? (
          <SearchFailed text={coverFetchErrorMessage(searchError, provider, t)} />
        ) : title.trim() !== searchedQuery ? (
          t('modal.search.typeToSearch')
        ) : (
          noResultsText
        )
      }
      onInputChange={(_event, value, reason) => {
        if (reason !== 'input' && reason !== 'clear') return;

        const hadSelection = selected !== null;
        detailRequestIdRef.current += 1;
        detailRequestRef.current?.abort();
        detailRequestRef.current = null;
        setIsLoading(false);
        setSelected(null);
        setSearchError(null);
        const query = value.trim().toLowerCase();
        const willSearch = query !== '' && query !== skipSearchForTitle?.trim().toLowerCase();
        if (!willSearch) setResults([]);
        setIsSearching(willSearch);
        onSelectionChange(null, false);
        onTitleChange(value, hadSelection);
      }}
      onChange={(_event, result) => void handleSelect(result)}
      onKeyDown={(event) => {
        // While results are open or on their way, Enter must not save the form with the half-typed title.
        const expanded = (event.target as HTMLElement).getAttribute('aria-expanded') === 'true';
        if (event.key === 'Enter' && !selected && (expanded || isSearching)) event.preventDefault();
      }}
      renderOption={(props, option) => {
        const { key, ...optionProps } = props;
        return (
          <Box component="li" key={key} {...optionProps} sx={{ display: 'flex', gap: 1.5 }}>
            <EntryCover src={option.poster_path} title={option.name} width={COVER_WIDTH} />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.35, overflowWrap: 'anywhere' }}>
                {option.name}
              </Typography>
              <Typography variant="caption" color="textSecondary" component="div">
                {yearOf(option)}
              </Typography>
            </Box>
          </Box>
        );
      }}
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
                  {(isSearching || isLoading) && (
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

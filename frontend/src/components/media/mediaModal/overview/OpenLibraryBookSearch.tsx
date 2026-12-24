'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Autocomplete,
  CircularProgress,
  TextField,
} from '@mui/material';
import { FieldAction, FIELD_SPINNER_RIGHT_PX } from './FieldAction';
import {
  useLazyFetchOpenLibraryBookQuery,
  useLazySearchOpenLibraryBooksQuery,
  type OpenLibraryBookLookup,
  type OpenLibraryBookSearchResult,
} from '@/redux/api';
import { useT } from '@/i18n';
import { coverFetchErrorMessage } from '../coverFetchError';
import { SearchFailed } from './SearchFailed';

const SEARCH_DEBOUNCE_MS = 400;
// Listbox padding is 8px on each end; a single-line option is 36px.
const VISIBLE_RESULT_ROWS = 5;
const LISTBOX_MAX_HEIGHT = 16 + 36 * VISIBLE_RESULT_ROWS;

interface OpenLibraryBookSearchProps {
  open: boolean;
  title: string;
  skipSearchForTitle?: string;
  // Extra field styles, e.g. room for a FieldAction button.
  fieldSx?: object;
  onTitleChange: (title: string, hadSelection: boolean) => void;
  onSelectionChange: (book: OpenLibraryBookSearchResult | null, loading: boolean) => void;
  onBookLoaded: (book: OpenLibraryBookLookup) => void;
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

// Debounced Open Library book autocomplete that loads cover and details on select.
export function OpenLibraryBookSearch({
  open,
  title,
  skipSearchForTitle,
  fieldSx,
  onTitleChange,
  onSelectionChange,
  onBookLoaded,
  onError,
  titleAction,
}: OpenLibraryBookSearchProps) {
  const t = useT();
  const [searchBooks] = useLazySearchOpenLibraryBooksQuery();
  const [fetchBook, bookState] = useLazyFetchOpenLibraryBookQuery();
  const [results, setResults] = useState<OpenLibraryBookSearchResult[]>([]);
  const [selectedBook, setSelectedBook] = useState<OpenLibraryBookSearchResult | null>(null);
  // From the first keystroke on, so waiting never looks like "nothing found".
  const [isSearching, setIsSearching] = useState(false);
  const [searchedQuery, setSearchedQuery] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<unknown>(null);
  const searchRequestIdRef = useRef(0);
  const detailRequestIdRef = useRef(0);
  const detailRequestRef = useRef<ReturnType<typeof fetchBook> | null>(null);

  useEffect(() => {
    if (!open || selectedBook) return;

    const query = title.trim();
    if (
      !query ||
      (skipSearchForTitle && query.toLowerCase() === skipSearchForTitle.trim().toLowerCase())
    ) {
      return;
    }

    const requestId = ++searchRequestIdRef.current;
    let request: ReturnType<typeof searchBooks> | undefined;
    const timer = window.setTimeout(() => {
      setIsSearching(true);
      request = searchBooks(query, true);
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
  }, [open, title, selectedBook, skipSearchForTitle, searchBooks]);

  // Details that arrive after the field is gone must not end up in whatever is open by then.
  useEffect(
    () => () => {
      detailRequestIdRef.current += 1;
      detailRequestRef.current?.abort();
    },
    [],
  );

  const handleSelect = async (book: OpenLibraryBookSearchResult | null) => {
    if (!book) return;

    const requestId = ++detailRequestIdRef.current;
    detailRequestRef.current?.abort();
    setSelectedBook(book);
    setResults([]);
    onSelectionChange(book, true);

    const request = fetchBook(book.id);
    detailRequestRef.current = request;
    try {
      const result = await request.unwrap();
      if (requestId === detailRequestIdRef.current) onBookLoaded(result);
    } catch (error) {
      if (isAbortError(error)) return;
      if (requestId === detailRequestIdRef.current) onError(error);
    } finally {
      if (requestId === detailRequestIdRef.current) {
        onSelectionChange(book, false);
        detailRequestRef.current = null;
      }
    }
  };

  return (
    <Autocomplete
      size="small"
      options={selectedBook ? [selectedBook] : results}
      value={selectedBook}
      inputValue={title}
      getOptionLabel={(option) =>
        option.first_publish_year == null
          ? option.name
          : `${option.name} (${option.first_publish_year})`
      }
      getOptionKey={(option) => option.id}
      isOptionEqualToValue={(option, value) => option.id === value.id}
      filterOptions={(options) => options}
      slotProps={{ listbox: { sx: { maxHeight: LISTBOX_MAX_HEIGHT, '& .MuiAutocomplete-option': { overflowWrap: 'anywhere' } } } }}
      loading={isSearching}
      loadingText={t('modal.search.searching')}
      noOptionsText={
        searchError ? (
          <SearchFailed text={coverFetchErrorMessage(searchError, 'Open Library', t)} />
        ) : title.trim() !== searchedQuery
          ? t('modal.search.typeToSearch')
          : t('modal.search.noBooks')
      }
      onInputChange={(_event, value, reason) => {
        if (reason !== 'input' && reason !== 'clear') return;

        const hadSelection = selectedBook !== null;
        detailRequestIdRef.current += 1;
        detailRequestRef.current?.abort();
        detailRequestRef.current = null;
        setSelectedBook(null);
        setSearchError(null);
        const query = value.trim().toLowerCase();
        const willSearch = query !== '' && query !== skipSearchForTitle?.trim().toLowerCase();
        // Earlier results stay visible until the new ones arrive.
        if (!willSearch) setResults([]);
        setIsSearching(willSearch);
        onSelectionChange(null, false);
        onTitleChange(value, hadSelection);
      }}
      onChange={(_event, book) => void handleSelect(book)}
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
                  {(isSearching || bookState.isFetching) && (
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

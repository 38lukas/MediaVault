'use client';

import { useT } from '@/i18n';
import {
  useLazyFetchOpenLibraryBookQuery,
  useLazySearchOpenLibraryBooksQuery,
  type OpenLibraryBookLookup,
} from '@/redux/api';
import { TitleSearch, type TitleSearchProps } from './TitleSearch';

// Search field for books from Open Library.
export function OpenLibraryBookSearch({
  onBookLoaded,
  ...props
}: TitleSearchProps & { onBookLoaded: (book: OpenLibraryBookLookup) => void }) {
  const t = useT();
  const [searchBooks] = useLazySearchOpenLibraryBooksQuery();
  const [fetchBook] = useLazyFetchOpenLibraryBookQuery();
  return (
    <TitleSearch
      {...props}
      provider="Open Library"
      noResultsText={t('modal.search.noBooks')}
      search={(name) => searchBooks(name, true)}
      load={({ id }) => fetchBook(id)}
      onLoaded={onBookLoaded}
      yearOf={(book) => book.first_publish_year}
    />
  );
}

'use client';

import { useState } from 'react';
import { Alert, Box } from '@mui/material';
import { getCoverProvider } from '@/components/media/mediaModal/constants';
import { coverFetchErrorMessage } from '@/components/media/mediaModal/coverFetchError';
import { IgdbGameSearch } from '@/components/media/mediaModal/overview/IgdbGameSearch';
import { OpenLibraryBookSearch } from '@/components/media/mediaModal/overview/OpenLibraryBookSearch';
import { TmdbTitleSearch } from '@/components/media/mediaModal/overview/TmdbTitleSearch';
import { useT } from '@/i18n';
import type { TmdbMediaType } from '@/redux/api';
import type { ListTitle } from '@/types/lists';
import type { MediaType } from '@/types/media';

// Finds a title that need not be in the library; the parent mounts it anew for every media type.
export function CatalogSearch({ mediaType, onPick }: { mediaType: MediaType; onPick: (title: ListTitle) => void }) {
  const t = useT();
  const provider = getCoverProvider(mediaType);
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  // Every pick starts a fresh search field.
  const [round, setRound] = useState(0);

  const search = {
    open: true,
    title,
    onTitleChange: (value: string) => {
      setTitle(value);
      setError(null);
    },
    onSelectionChange: (result: { name: string } | null, loading: boolean) => {
      if (result && loading) setTitle(result.name);
    },
    onError: (failure: unknown) => setError(coverFetchErrorMessage(failure, provider, t)),
  };
  const pick = (result: { name: string; external_id: string; poster_path: string | null }) => {
    onPick({ external_id: result.external_id, title: result.name, media_type: mediaType, poster_path: result.poster_path });
    setTitle('');
    setRound((count) => count + 1);
  };

  return (
    <Box>
      {provider === 'IGDB' ? (
        <IgdbGameSearch key={round} {...search} onGameLoaded={pick} />
      ) : provider === 'TMDB' ? (
        <TmdbTitleSearch key={round} {...search} mediaType={mediaType as TmdbMediaType} onTitleLoaded={pick} />
      ) : (
        <OpenLibraryBookSearch key={round} {...search} onBookLoaded={pick} />
      )}
      {error && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {error}
        </Alert>
      )}
    </Box>
  );
}

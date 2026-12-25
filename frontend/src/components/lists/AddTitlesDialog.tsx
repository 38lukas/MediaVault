'use client';

import { useState, type ReactNode } from 'react';
import {
  Alert,
  Box,
  ButtonBase,
  CircularProgress,
  Dialog,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
} from '@mui/material';
import { DialogHeader } from '@/components/common/DialogHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadError } from '@/components/common/LoadError';
import { EntryCover } from '@/components/journal/EntryCover';
import { Loader } from '@/components/layout/Loader';
import { coverFetchErrorMessage } from '@/components/media/mediaModal/coverFetchError';
import { ChipPicker } from '@/components/media/mediaModal/overview/ChipPicker';
import { useT } from '@/i18n';
import { mediaTypeLabel } from '@/i18n/labels';
import { AddIcon, ArrowBackIcon, CheckIcon, ChevronRightIcon, SearchIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useCloseOnBack } from '@/lib/useCloseOnBack';
import { useIsLow, useIsMobile } from '@/lib/useIsMobile';
import { useOwnSettings } from '@/lib/useOwnSettings';
import {
  useAddMediaListItemMutation,
  useFetchTmdbTitleQuery,
  useGetMediaEntriesQuery,
  useRemoveMediaListItemMutation,
  type TmdbMediaType,
} from '@/redux/api';
import { offeredMediaTypes } from '@/redux/slices/mediaModalSlice';
import type { ListTitle, MediaList } from '@/types/lists';
import { formatMediaTitle, mediaDisplayTitle, type MediaType } from '@/types/media';
import { getApiErrorMessage } from '@/utils/apiError';
import { fuzzyFilter } from '@/utils/fuzzySearch';
import { useCatalogSearch, type CatalogTitle } from './useCatalogSearch';

const MAX_RESULTS = 50;

type Source = MediaType | 'library';
// What a row puts into the list, or takes out again.
type Pick = { key: string; title: string } & ({ entryId: number } | { missing: ListTitle });

function ResultRow({
  poster,
  title,
  info,
  state,
  onClick,
}: {
  poster: string | null | undefined;
  title: string;
  info: ReactNode;
  // "open" leads to the seasons of a show.
  state: 'add' | 'added' | 'pending' | 'open';
  onClick: () => void;
}) {
  const added = state === 'added';
  return (
    <ButtonBase
      onClick={onClick}
      aria-pressed={state === 'open' ? undefined : added}
      aria-busy={state === 'pending'}
      sx={{
        display: 'flex',
        justifyContent: 'flex-start',
        gap: 1.5,
        width: '100%',
        p: 1,
        borderRadius: 2,
        textAlign: 'left',
        fontFamily: 'inherit',
        '&:hover': { backgroundColor: palette.fieldBg },
        '&.Mui-focusVisible': { outline: `2px solid ${palette.primary}`, outlineOffset: -2 },
      }}
    >
      <EntryCover src={poster} title={title} width={44} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.4, overflowWrap: 'anywhere' }}>
          {title}
        </Typography>
        <Typography variant="caption" color="textSecondary" component="div">
          {info}
        </Typography>
      </Box>
      <Box
        aria-hidden
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 32,
          height: 32,
          flexShrink: 0,
          borderRadius: '50%',
          ...(state === 'open'
            ? { color: 'text.secondary' }
            : {
                border: `1px solid ${added ? palette.primary : palette.borderStrong}`,
                color: added ? palette.primaryContrast : palette.primary,
                backgroundColor: added ? palette.primary : 'transparent',
                transition: 'background-color 150ms, color 150ms',
              }),
        }}
      >
        {state === 'pending' ? (
          <CircularProgress size={16} />
        ) : state === 'open' ? (
          <ChevronRightIcon />
        ) : added ? (
          <CheckIcon sx={{ fontSize: 18 }} />
        ) : (
          <AddIcon sx={{ fontSize: 18 }} />
        )}
      </Box>
    </ButtonBase>
  );
}

// The whole show and its seasons, each with its own place in the list.
function Seasons({ show, row }: { show: CatalogTitle & { showId: number }; row: (pick: Pick, info: ReactNode) => ReactNode }) {
  const t = useT();
  const { title_language: language } = useOwnSettings();
  const { data, error, isFetching, refetch } = useFetchTmdbTitleQuery({
    id: show.showId,
    mediaType: show.media_type as TmdbMediaType,
    language,
  });
  if (isFetching && !data) return <Loader size="section" label={t('lists.loadingSeasons')} />;
  if (!data) return <LoadError message={coverFetchErrorMessage(error, 'TMDB', t)} onRetry={refetch} />;

  const seasons = data.seasons ?? [];
  const pick = (id: string, title: string, poster: string | null): Pick => ({
    key: id,
    title,
    missing: { external_id: id, title, media_type: show.media_type, poster_path: poster ?? show.poster_path },
  });
  return (
    <>
      {row(pick(show.external_id, show.title, data.poster_path), t('lists.wholeShow', { count: seasons.length }))}
      {seasons.map((season) =>
        row(
          pick(
            `${show.external_id}_s${season.season_number}`,
            formatMediaTitle(show.title, season.name),
            season.poster_path ?? data.poster_path,
          ),
          [
            season.air_date?.slice(0, 4),
            season.episode_count && t('lists.episodeCount', { count: season.episode_count }),
          ]
            .filter(Boolean)
            .join(' · '),
        ),
      )}
    </>
  );
}

function CatalogResults({
  query,
  mediaType,
  row,
  onOpenShow,
  owned,
}: {
  query: string;
  mediaType: MediaType;
  row: (pick: Pick, info: ReactNode) => ReactNode;
  onOpenShow: (show: CatalogTitle) => void;
  owned: Set<string>;
}) {
  const t = useT();
  const { results, searching, error, provider } = useCatalogSearch(query, mediaType);
  if (error) return <Alert severity="error">{coverFetchErrorMessage(error, provider, t)}</Alert>;
  if (results.length === 0) {
    if (searching) return <Loader size="section" label={t('modal.search.searching')} />;
    return (
      <EmptyState
        small
        icon={SearchIcon}
        title={query.trim() ? t('lists.noMatches') : t('lists.searchHint', { type: mediaTypeLabel(t, mediaType) })}
      />
    );
  }
  return (
    <Box sx={{ opacity: searching ? 0.5 : 1, transition: 'opacity 150ms' }}>
      {results.map((title) => {
        const { external_id, media_type, poster_path, year } = title;
        const info = [year, owned.has(external_id) && t('lists.inYourLibrary')].filter(Boolean).join(' · ');
        return title.showId == null ? (
          row({ key: external_id, title: title.title, missing: { external_id, title: title.title, media_type, poster_path } }, info)
        ) : (
          <ResultRow
            key={external_id}
            poster={poster_path}
            title={title.title}
            info={info}
            state="open"
            onClick={() => onOpenShow(title)}
          />
        );
      })}
    </Box>
  );
}

function AddTitles({ list, open, onClose }: { list: MediaList; open: boolean; onClose: () => void }) {
  const t = useT();
  const { hidden_media_types: hiddenTypes } = useOwnSettings();
  const library = useGetMediaEntriesQuery();
  const [addItem] = useAddMediaListItemMutation();
  const [removeItem] = useRemoveMediaListItemMutation();
  const [source, setSource] = useState<Source>('library');
  const [query, setQuery] = useState('');
  const [show, setShow] = useState<CatalogTitle | null>(null);
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  useCloseOnBack(open, () => {
    if (show) setShow(null);
    else onClose();
  });

  const entries = library.data ?? [];
  // A show counts as owned with any of its seasons.
  const owned = new Set(entries.flatMap(({ external_id: id }) => (id ? [id, id.replace(/_s\d+$/, '')] : [])));

  const placeOf = (pick: Pick) =>
    list.items.find((item) =>
      'entryId' in pick
        ? item.entry?.id === pick.entryId
        : (item.entry ?? item.missing)?.external_id === pick.missing.external_id,
    );

  const toggle = async (pick: Pick) => {
    if (pending.has(pick.key)) return;
    setError(null);
    setPending((keys) => new Set(keys).add(pick.key));
    const place = placeOf(pick);
    try {
      if (place) await removeItem({ listId: list.id, itemId: place.id }).unwrap();
      else {
        await addItem({
          listId: list.id,
          ...('entryId' in pick ? { entryId: pick.entryId } : { missing: pick.missing }),
        }).unwrap();
      }
    } catch (failure) {
      setError(getApiErrorMessage(failure, t(place ? 'lists.removeFailed' : 'lists.addFailed'), t));
    }
    setPending((keys) => new Set([...keys].filter((key) => key !== pick.key)));
  };

  const row = (pick: Pick, info: ReactNode, poster?: string | null) => (
    <ResultRow
      key={pick.key}
      poster={'missing' in pick ? pick.missing.poster_path : poster}
      title={pick.title}
      info={info}
      state={pending.has(pick.key) ? 'pending' : placeOf(pick) ? 'added' : 'add'}
      onClick={() => void toggle(pick)}
    />
  );

  const matches = source === 'library' ? fuzzyFilter(entries, query, mediaDisplayTitle).slice(0, MAX_RESULTS) : [];

  return (
    <>
      <DialogHeader
        title={
          show ? (
            <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <IconButton
                aria-label={t('lists.backToResults')}
                onClick={() => setShow(null)}
                sx={{ width: 40, height: 40, my: -0.5, ml: -1 }}
              >
                <ArrowBackIcon fontSize="small" />
              </IconButton>
              {show.title}
            </Box>
          ) : (
            t('lists.addTitles')
          )
        }
        onClose={onClose}
      />
      {!show && (
        <Box sx={{ px: { xs: 2, sm: 3 }, pb: 1.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <TextField
            autoFocus
            fullWidth
            size="small"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('lists.searchPlaceholder')}
            // The browser's own clear button is blue.
            sx={{ '& input::-webkit-search-cancel-button': { filter: 'grayscale(1) brightness(1.6)' } }}
            slotProps={{
              htmlInput: { 'aria-label': t('lists.searchPlaceholder'), maxLength: 200 },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          />
          <ChipPicker<Source>
            label={t('lists.source')}
            hideLabel
            options={['library', ...offeredMediaTypes(hiddenTypes)]}
            value={source}
            onChange={setSource}
            getOptionLabel={(option) => (option === 'library' ? t('lists.sourceLibrary') : mediaTypeLabel(t, option))}
            getSelectedColors={() => ({
              bg: palette.selectedBg,
              border: palette.primary,
              color: palette.primary,
            })}
          />
        </Box>
      )}
      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ mx: { xs: 2, sm: 3 }, mb: 1 }}>
          {error}
        </Alert>
      )}
      {/* The results stay behind the seasons, so going back finds them as they were. */}
      <Box
        sx={{
          display: show ? 'none' : 'block',
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          px: { xs: 1, sm: 2 },
          pb: 2,
          borderTop: `1px solid ${palette.border}`,
          pt: 1,
        }}
      >
        {source !== 'library' ? (
          <CatalogResults
            key={source}
            query={query}
            mediaType={source}
            row={row}
            onOpenShow={setShow}
            owned={owned}
          />
        ) : library.isError ? (
          <LoadError
            message={getApiErrorMessage(library.error, t('lists.libraryLoadFailed'), t)}
            onRetry={library.refetch}
          />
        ) : library.isLoading ? (
          <Loader size="section" label={t('lists.loadingLibrary')} />
        ) : matches.length === 0 ? (
          <EmptyState
            small
            icon={SearchIcon}
            title={t(entries.length === 0 ? 'lists.libraryEmpty' : 'lists.noMatches')}
            text={t('lists.tryCatalog')}
          />
        ) : (
          matches.map((entry) =>
            row(
              { key: `entry_${entry.id}`, title: mediaDisplayTitle(entry), entryId: entry.id },
              mediaTypeLabel(t, entry.media_type),
              entry.poster_path,
            ),
          )
        )}
      </Box>
      {show?.showId != null && (
        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            px: { xs: 1, sm: 2 },
            pb: 2,
            pt: 1,
            borderTop: `1px solid ${palette.border}`,
          }}
        >
          <Seasons show={{ ...show, showId: show.showId }} row={row} />
        </Box>
      )}
    </>
  );
}

// Finds titles in the library or in the catalogues and puts them into the list; a second tap takes them out again.
export function AddTitlesDialog(props: { list: MediaList; open: boolean; onClose: () => void }) {
  const isMobile = useIsMobile();
  const isLow = useIsLow();
  const fullScreen = isMobile || isLow;
  return (
    <Dialog
      open={props.open}
      onClose={props.onClose}
      fullWidth
      fullScreen={fullScreen}
      maxWidth="sm"
      // Always the same height, so the window does not jump with the number of results.
      slotProps={{ paper: { sx: fullScreen ? undefined : { height: 'min(760px, calc(100dvh - 64px))' } } }}
    >
      <AddTitles {...props} />
    </Dialog>
  );
}

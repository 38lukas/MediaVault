'use client';

import { useEffect, useEffectEvent, useRef, useState, type MouseEvent } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Grid,
  IconButton,
  InputAdornment,
  ListSubheader,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  AddIcon,
  CheckIcon,
  CloseIcon,
  DeleteOutlinedIcon,
  DragIndicatorIcon,
  EditOutlinedIcon,
  KeyboardArrowDownIcon,
  KeyboardArrowUpIcon,
  SearchIcon,
} from '@/lib/icons';
import { Select } from '@/components/common/Select';
import { EmptyState } from '@/components/common/EmptyState';
import { StarRating } from '@/components/common/StarRating';
import { StatusLabel } from '@/components/common/StatusLabel';
import { EntrySummary } from '@/components/journal/EntrySummary';
import { MediaCard } from '@/components/media/MediaCard';
import { MediaCover } from '@/components/media/MediaCover';
import { palette } from '@/lib/palette';
import { visuallyHidden } from '@/lib/theme';
import { useAppDispatch } from '@/redux/hooks';
import {
  useAddMediaListItemMutation,
  useRemoveMediaListItemMutation,
  useReorderMediaListMutation,
} from '@/redux/api';
import { openEditMediaModal } from '@/redux/slices/mediaModalSlice';
import { listItemTitle, type ListTitle, type MediaList, type MediaListItem, type MediaListWrite } from '@/types/lists';
import { MEDIA_TYPES, mediaDisplayTitle, type MediaItem, type MediaType } from '@/types/media';
import { getApiErrorMessage } from '@/utils/apiError';
import { fuzzyFilter } from '@/utils/fuzzySearch';
import { useT } from '@/i18n';
import { mediaTypeLabel } from '@/i18n/labels';
import { CatalogSearch } from './CatalogSearch';
import { MissingCard, missingCoverSx } from './MissingCard';
import { titleCount } from './titleCount';
import { useAddMissing } from './useAddMissing';

const MAX_RESULTS = 50;

export const VIEW_COLS = { xs: 6, sm: 4, md: 3, lg: 2.4, xl: 2 } as const;

export function moveItem(items: MediaListItem[], from: number, to: number): MediaListItem[] | null {
  if (to < 0 || to >= items.length || from === to) return null;
  const next = items.slice();
  const [moved] = next.splice(from, 1);
  if (!moved) return null;
  next.splice(to, 0, moved);
  return next;
}

// One list; the parent mounts it anew for every list.
export function ListDetail({
  list,
  library,
  libraryLoading,
  libraryError,
  readOnly,
  onSave,
  onDelete,
}: {
  list: MediaList;
  library: MediaItem[];
  libraryLoading: boolean;
  libraryError: string | null;
  readOnly: boolean;
  onSave: (body: MediaListWrite) => void;
  onDelete: () => void;
}) {
  const dispatch = useAppDispatch();
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(list.name);
  const [draftDescription, setDraftDescription] = useState(list.description ?? '');
  const [query, setQuery] = useState('');
  // Where to look for titles to add: the library, or everything of one media type.
  const [source, setSource] = useState<MediaType | 'library'>('library');
  const { addMissing, loadingId } = useAddMissing();
  const [override, setOverride] = useState<MediaListItem[] | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [addItem, addState] = useAddMediaListItemMutation();
  const [removeItem, removeState] = useRemoveMediaListItemMutation();
  const [reorder, reorderState] = useReorderMediaListMutation();
  // What just changed, for screen readers.
  const [announcement, setAnnouncement] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const serverKey = list.items.map((item) => item.id).join(',');
  const overrideKey = override?.map((item) => item.id).join(',') ?? null;
  if (override && overrideKey === serverKey) {
    setOverride(null);
  }

  const freshById = new Map(list.items.map((item) => [item.id, item]));
  const items =
    override && overrideKey !== serverKey
      ? override.map((item) => freshById.get(item.id) ?? item)
      : list.items;

  const inList = new Set(list.items.map((item) => item.entry?.id));
  const missingCount = items.filter((item) => item.missing).length;
  const openItem = (item: MediaListItem) => {
    if (item.entry) dispatch(openEditMediaModal(item.entry));
    else if (!readOnly) void addMissing(item.missing);
  };
  const busy = addState.isLoading || removeState.isLoading || reorderState.isLoading;

  const applyOrder = (next: MediaListItem[]) => {
    setOverride(next);
    setActionError(null);
    void reorder({ listId: list.id, itemIds: next.map((item) => item.id) })
      .unwrap()
      .catch((error: unknown) => {
        setOverride(null);
        setActionError(getApiErrorMessage(error, t('lists.reorderFailed'), t));
      });
  };

  const editingEnabled = editing && !readOnly;

  const startEditing = () => {
    setDraftName(list.name);
    setDraftDescription(list.description ?? '');
    setEditing(true);
  };

  // Name and description are saved like the titles: at once, here when their field is left.
  const saveMeta = () => {
    const name = draftName.trim();
    const description = draftDescription.trim() || null;
    if (!editingEnabled || !name) return;
    if (name !== list.name || description !== (list.description ?? null)) onSave({ name, description });
  };

  // Leaving with the back button does not blur the field.
  const saveOnLeave = useEffectEvent(saveMeta);
  useEffect(() => () => saveOnLeave(), []);

  const move = (from: number, to: number) => {
    if (!editingEnabled || busy) return;
    const next = moveItem(items, from, to);
    if (!next) return;
    applyOrder(next);
    setAnnouncement(
      t('lists.movedTo', { title: listItemTitle(next[to]), position: to + 1, count: next.length }),
    );
  };

  const add = (what: { entryId: number } | { missing: ListTitle }, title: string) => {
    if (!editingEnabled || addState.isLoading) return;
    setActionError(null);
    // The next title can be typed right away, or picked from the same results.
    searchRef.current?.select();
    void addItem({ listId: list.id, ...what })
      .unwrap()
      .then(() => setAnnouncement(t('lists.added', { title })))
      .catch((error: unknown) => {
        setActionError(getApiErrorMessage(error, t('lists.addFailed'), t));
      });
  };

  const remove = (item: MediaListItem, event: MouseEvent<HTMLElement>) => {
    if (!editingEnabled || removeState.isLoading) return;
    setActionError(null);
    // The button disappears with its row; keep the focus at this place of the list.
    const row = event.currentTarget.closest('[role="listitem"]');
    ((row?.nextElementSibling ?? row?.previousElementSibling) as HTMLElement | null)?.focus();
    void removeItem({ listId: list.id, itemId: item.id })
      .unwrap()
      .then(() => setAnnouncement(t('lists.removed', { title: listItemTitle(item) })))
      .catch((error: unknown) => {
        setActionError(getApiErrorMessage(error, t('lists.removeFailed'), t));
      });
  };

  return (
    <Stack spacing={2.5}>
      {editingEnabled ? (
        <Stack spacing={1.5}>
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 1,
              flexWrap: 'wrap',
            }}
          >
            <Button
              variant="outlined"
              color="error"
              startIcon={<DeleteOutlinedIcon />}
              sx={{ minHeight: 40 }}
              onClick={onDelete}
            >
              {t('common.delete')}
            </Button>
            <Button
              variant="contained"
              startIcon={<CheckIcon />}
              sx={{ minHeight: 40 }}
              onClick={() => {
                saveMeta();
                setEditing(false);
              }}
              disabled={!draftName.trim()}
            >
              {t('lists.done')}
            </Button>
          </Box>
          <TextField
            label={t('lists.name')}
            value={draftName}
            onChange={(event) => setDraftName(event.target.value)}
            onBlur={saveMeta}
            required
            fullWidth
            error={!draftName.trim()}
            slotProps={{ htmlInput: { maxLength: 120 } }}
          />
          <TextField
            label={t('lists.description')}
            value={draftDescription}
            onChange={(event) => setDraftDescription(event.target.value)}
            fullWidth
            multiline
            minRows={2}
            onBlur={saveMeta}
            slotProps={{ htmlInput: { maxLength: 1000 } }}
          />
        </Stack>
      ) : (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: { xs: 'wrap', sm: 'nowrap' },
            gap: 2,
          }}
        >
          <Box sx={{ minWidth: 0, flex: { xs: '1 1 100%', sm: '1 1 auto' } }}>
            <Typography
              component="h2"
              variant="h5"
              sx={{
                fontWeight: 700,
                lineHeight: 1.2,
                fontSize: '1.5rem',
                overflowWrap: 'anywhere',
              }}
            >
              {list.name}
            </Typography>
            {list.description && (
              <Typography
                color="textSecondary"
                sx={{ mt: 1.25, whiteSpace: 'pre-wrap', maxWidth: '68ch', lineHeight: 1.6 }}
              >
                {list.description}
              </Typography>
            )}
            {items.length > 0 && (
              <Typography variant="body2" color="textSecondary" sx={{ mt: 1.25 }}>
                {titleCount(t, items.length)}
                {missingCount > 0 && ` · ${t('lists.inLibraryCount', { count: items.length - missingCount })}`}
              </Typography>
            )}
          </Box>
          {!readOnly && (
            <Button
              variant="outlined"
              startIcon={<EditOutlinedIcon />}
              onClick={startEditing}
              sx={{ flexShrink: 0, minHeight: 40 }}
            >
              {t('common.edit')}
            </Button>
          )}
        </Box>
      )}

      {editingEnabled && (
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Select
            size="small"
            value={source}
            onChange={(event) => setSource(event.target.value)}
            inputProps={{ 'aria-label': t('lists.source') }}
            sx={{ width: { xs: 128, sm: 180 }, flexShrink: 0, alignSelf: 'flex-start' }}
          >
            <MenuItem value="library">{t('lists.sourceLibrary')}</MenuItem>
            <ListSubheader>{t('lists.sourceCatalog')}</ListSubheader>
            {MEDIA_TYPES.map((type) => (
              <MenuItem key={type} value={type}>
                {mediaTypeLabel(t, type)}
              </MenuItem>
            ))}
          </Select>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            {source === 'library' ? (
            <Autocomplete
              options={library}
              value={null}
              inputValue={query}
              onInputChange={(_event, value, reason) => {
                if (reason === 'input' || reason === 'clear') setQuery(value);
              }}
              onChange={(_event, item) => {
                if (item) add({ entryId: item.id }, mediaDisplayTitle(item));
              }}
              onKeyDown={(event) => {
                // Holding Enter must not add one title after the other.
                if (event.key === 'Enter' && event.repeat) event.defaultMuiPrevented = true;
              }}
              getOptionKey={(item) => item.id}
              getOptionLabel={(item) => mediaDisplayTitle(item)}
              getOptionDisabled={(item) => inList.has(item.id)}
              filterOptions={(options, state) =>
                fuzzyFilter(options, state.inputValue, mediaDisplayTitle).slice(0, MAX_RESULTS)
              }
              isOptionEqualToValue={(option, value) => option.id === value.id}
              autoHighlight
              disableCloseOnSelect
              clearOnBlur={false}
              noOptionsText={
                libraryLoading ? (
                  t('lists.loadingLibrary')
                ) : (
                  <EmptyState small title={t(library.length === 0 ? 'lists.libraryEmpty' : 'lists.noMatches')} />
                )
              }
              slotProps={{ listbox: { sx: { maxHeight: 320 } } }}
              renderOption={(props, option) => {
                const { key, ...optionProps } = props;
                return (
                  <Box component="li" key={key} {...optionProps} sx={{ display: 'flex', gap: 1.5, minHeight: 56 }}>
                    <EntrySummary item={option} coverWidth={32} />
                    {inList.has(option.id) && (
                      <Box
                        sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0, fontSize: '0.75rem' }}
                      >
                        <CheckIcon sx={{ fontSize: '1rem', color: palette.primary }} />
                        {t('lists.inList')}
                      </Box>
                    )}
                  </Box>
                );
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  inputRef={searchRef}
                  // An empty list is opened to fill it.
                  autoFocus={list.items.length === 0}
                  size="small"
                  placeholder={t('lists.addTitles')}
                  slotProps={{
                    ...params.slotProps,
                    input: {
                      ...params.slotProps.input,
                      startAdornment: (
                        <>
                          <InputAdornment position="start">
                            <SearchIcon fontSize="small" />
                          </InputAdornment>
                          {params.slotProps.input.startAdornment}
                        </>
                      ),
                    },
                  }}
                />
              )}
            />
            ) : (
              <CatalogSearch key={source} mediaType={source} onPick={(missing) => add({ missing }, missing.title)} />
            )}
          </Box>
        </Box>
      )}

      {libraryError && editingEnabled && <Alert severity="error">{libraryError}</Alert>}
      {actionError && (
        <Alert severity="error" onClose={() => setActionError(null)}>
          {actionError}
        </Alert>
      )}

      <Box role="status" sx={visuallyHidden}>
        {announcement}
      </Box>

      {items.length === 0 && (
        <EmptyState
          small
          title={t('lists.emptyList')}
          text={editingEnabled && t('lists.emptyEditable')}
          action={
            !readOnly &&
            !editing && (
              <Button variant="contained" startIcon={<AddIcon />} onClick={startEditing}>
                {t('lists.addTitles')}
              </Button>
            )
          }
        />
      )}

      {items.length > 0 && editingEnabled && (
        <Stack spacing={1} role="list" aria-label={t('lists.entriesAria', { name: list.name })}>
          {items.map((item, index) => {
            const title = listItemTitle(item);
            const shown = item.entry ?? item.missing;
            const dragging = dragIndex === index;
            const dropTarget = overIndex === index && dragIndex !== null && dragIndex !== index;
            return (
              <Box
                key={item.id}
                role="listitem"
                tabIndex={-1}
                onClick={() => openItem(item)}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = 'move';
                  if (overIndex !== index) setOverIndex(index);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const from = dragIndex;
                  setDragIndex(null);
                  setOverIndex(null);
                  if (from == null) return;
                  move(from, index);
                }}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: { xs: 'wrap', sm: 'nowrap' },
                  gap: { xs: 1, sm: 1.25 },
                  px: { xs: 1, sm: 1.25 },
                  py: 1,
                  borderRadius: 2,
                  cursor: 'pointer',
                  border: `1px solid ${dropTarget ? palette.primary : palette.border}`,
                  backgroundColor: dragging ? palette.selectedBg : palette.surfaceElevated,
                  '&:focus-visible': { outline: `2px solid ${palette.primary}`, outlineOffset: 2 },
                }}
              >
                <Box
                  draggable={!busy}
                  aria-label={t('lists.dragAria', { title })}
                  onClick={(event) => event.stopPropagation()}
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData('text/plain', String(index));
                    setDragIndex(index);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setOverIndex(null);
                  }}
                  sx={{
                    display: { xs: 'none', sm: 'flex' },
                    color: 'text.secondary',
                    cursor: busy ? 'default' : 'grab',
                    flexShrink: 0,
                  }}
                >
                  <DragIndicatorIcon fontSize="small" />
                </Box>

                <Typography
                  variant="body2"
                  color="textSecondary"
                  sx={{ width: { xs: 20, sm: 24 }, textAlign: 'right', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}
                >
                  {index + 1}
                </Typography>

                <Box
                  sx={{
                    width: { xs: 32, sm: 40 },
                    height: { xs: 48, sm: 60 },
                    borderRadius: 1,
                    overflow: 'hidden',
                    flexShrink: 0,
                    backgroundColor: palette.paper,
                    ...(item.missing && missingCoverSx),
                  }}
                >
                  <MediaCover
                    src={shown.poster_path}
                    title={title}
                    mediaType={shown.media_type}
                    decorative
                  />
                </Box>

                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography
                    sx={{
                      fontWeight: 600,
                      overflowWrap: 'anywhere',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {title}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', columnGap: 1, flexWrap: 'wrap', mt: 0.25, minWidth: 0 }}>
                    <Typography variant="caption" color="textSecondary" noWrap sx={{ display: 'flex', gap: 1 }}>
                      {mediaTypeLabel(t, shown.media_type)}
                      {item.entry ? <StatusLabel status={item.entry.status} /> : <span>{t('lists.missing')}</span>}
                    </Typography>
                    {item.entry?.rating != null && (
                      <StarRating value={item.entry.rating} readOnly size="small" />
                    )}
                  </Box>
                </Box>

                <Box
                  sx={{
                    display: 'flex',
                    flexShrink: 0,
                    flexBasis: { xs: '100%', sm: 'auto' },
                    justifyContent: 'flex-end',
                    '& .MuiIconButton-root': { minWidth: 40, minHeight: 40 },
                    '& [aria-disabled="true"]': { opacity: 0.35, pointerEvents: 'none' },
                  }}
                  onClick={(event) => event.stopPropagation()}
                >
                  <IconButton
                    size="small"
                    aria-label={t('lists.moveUpAria', { title })}
                    // Not `disabled`: that would drop the keyboard focus after every step.
                    aria-disabled={index === 0}
                    onClick={() => move(index, index - 1)}
                  >
                    <KeyboardArrowUpIcon fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    aria-label={t('lists.moveDownAria', { title })}
                    aria-disabled={index === items.length - 1}
                    onClick={() => move(index, index + 1)}
                  >
                    <KeyboardArrowDownIcon fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    aria-label={t('lists.removeAria', { title })}
                    onClick={(event) => remove(item, event)}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Box>
              </Box>
            );
          })}
        </Stack>
      )}

      {items.length > 0 && !editingEnabled && (
        <Grid container spacing={2}>
          {items.map((item, index) => (
            <Grid key={item.id} size={VIEW_COLS}>
              <Box sx={{ position: 'relative' }}>
                <Box
                  aria-hidden
                  sx={{
                    position: 'absolute',
                    top: 8,
                    left: 8,
                    zIndex: 2,
                    minWidth: 36,
                    height: 36,
                    px: 1,
                    borderRadius: 999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'rgba(0,0,0,0.82)',
                    border: '1px solid rgba(255,255,255,0.35)',
                    color: '#fff',
                    fontSize: '1rem',
                    fontWeight: 700,
                    lineHeight: 1,
                    fontVariantNumeric: 'tabular-nums',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.55)',
                    pointerEvents: 'none',
                  }}
                >
                  {index + 1}
                </Box>
                {item.entry ? (
                  <MediaCard item={item.entry} onClick={() => openItem(item)} />
                ) : (
                  <MissingCard
                    missing={item.missing}
                    loading={loadingId === item.missing.external_id}
                    onAdd={readOnly ? undefined : () => openItem(item)}
                  />
                )}
              </Box>
            </Grid>
          ))}
        </Grid>
      )}
    </Stack>
  );
}

'use client';

import { useState } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Grid,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  CheckIcon,
  CloseIcon,
  DeleteOutlinedIcon,
  DragIndicatorIcon,
  EditOutlinedIcon,
  KeyboardArrowDownIcon,
  KeyboardArrowUpIcon,
  SearchIcon,
} from '@/lib/icons';
import { StarRating } from '@/components/common/StarRating';
import { MediaCard } from '@/components/media/MediaCard';
import { MediaCover } from '@/components/media/MediaCover';
import { palette } from '@/lib/palette';
import { useAppDispatch } from '@/redux/hooks';
import {
  useAddMediaListItemMutation,
  useRemoveMediaListItemMutation,
  useReorderMediaListMutation,
  useUpdateMediaListMutation,
} from '@/redux/api';
import { openEditMediaModal } from '@/redux/slices/mediaModalSlice';
import type { MediaList, MediaListItem } from '@/types/lists';
import { mediaDisplayTitle, type MediaItem } from '@/types/media';
import { getApiErrorMessage } from '@/utils/apiError';
import { fuzzyFilter } from '@/utils/fuzzySearch';
import { useT } from '@/i18n';
import { mediaTypeLabel, statusLabel } from '@/i18n/labels';
import { getStatusColor } from '@/utils/mediaStatus';
import { titleCount } from './titleCount';

export const VIEW_COLS = { xs: 6, sm: 4, md: 3, lg: 2.4, xl: 2 } as const;

export function moveItem(items: MediaListItem[], from: number, to: number): MediaListItem[] | null {
  if (to < 0 || to >= items.length || from === to) return null;
  const next = items.slice();
  const [moved] = next.splice(from, 1);
  if (!moved) return null;
  next.splice(to, 0, moved);
  return next;
}

export function ListDetail({
  list,
  library,
  libraryLoading,
  libraryError,
  readOnly,
  onDelete,
}: {
  list: MediaList;
  library: MediaItem[];
  libraryLoading: boolean;
  libraryError: string | null;
  readOnly: boolean;
  onDelete: () => void;
}) {
  const dispatch = useAppDispatch();
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(list.name);
  const [draftDescription, setDraftDescription] = useState(list.description ?? '');
  const [metaError, setMetaError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [queryListId, setQueryListId] = useState(list.id);
  const [override, setOverride] = useState<MediaListItem[] | null>(null);
  const [overrideListId, setOverrideListId] = useState(list.id);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [addItem, addState] = useAddMediaListItemMutation();
  const [removeItem, removeState] = useRemoveMediaListItemMutation();
  const [reorder, reorderState] = useReorderMediaListMutation();
  const [updateList, updateState] = useUpdateMediaListMutation();

  if (queryListId !== list.id) {
    setQueryListId(list.id);
    setQuery('');
    setActionError(null);
    setDragIndex(null);
    setOverIndex(null);
    setEditing(false);
    setDraftName(list.name);
    setDraftDescription(list.description ?? '');
    setMetaError(null);
  }
  if (override && overrideListId !== list.id) {
    setOverride(null);
  }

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

  const inList = new Set(list.items.map((item) => item.entry.id));
  const available = library.filter((item) => !inList.has(item.id));
  const busy = addState.isLoading || removeState.isLoading || reorderState.isLoading;

  const applyOrder = (next: MediaListItem[]) => {
    setOverrideListId(list.id);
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
    setMetaError(null);
    setEditing(true);
  };

  const finishEditing = () => {
    const name = draftName.trim();
    const description = draftDescription.trim() || null;
    if (!name) {
      setMetaError(t('lists.nameRequired'));
      return;
    }
    const unchanged = name === list.name && description === (list.description ?? null);
    if (unchanged) {
      setMetaError(null);
      setEditing(false);
      return;
    }
    void updateList({ id: list.id, body: { name, description } })
      .unwrap()
      .then(() => {
        setMetaError(null);
        setEditing(false);
      })
      .catch((error: unknown) => {
        setMetaError(getApiErrorMessage(error, t('lists.updateFailed'), t));
      });
  };

  const move = (from: number, to: number) => {
    if (!editingEnabled || busy) return;
    const next = moveItem(items, from, to);
    if (!next) return;
    applyOrder(next);
  };

  const add = (entryId: number) => {
    if (!editingEnabled || addState.isLoading) return;
    setActionError(null);
    void addItem({ listId: list.id, entryId })
      .unwrap()
      .then(() => setQuery(''))
      .catch((error: unknown) => {
        setActionError(getApiErrorMessage(error, t('lists.addFailed'), t));
      });
  };

  const remove = (itemId: number) => {
    if (!editingEnabled || removeState.isLoading) return;
    setActionError(null);
    void removeItem({ listId: list.id, itemId })
      .unwrap()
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
              disabled={updateState.isLoading}
            >
              {t('common.delete')}
            </Button>
            <Button
              variant="contained"
              startIcon={<CheckIcon />}
              sx={{ minHeight: 40 }}
              onClick={finishEditing}
              disabled={updateState.isLoading}
            >
              {updateState.isLoading ? t('common.saving') : t('lists.done')}
            </Button>
          </Box>
          <TextField
            label={t('lists.name')}
            value={draftName}
            onChange={(event) => setDraftName(event.target.value)}
            required
            fullWidth
            disabled={updateState.isLoading}
            slotProps={{ htmlInput: { maxLength: 120 } }}
          />
          <TextField
            label={t('lists.description')}
            value={draftDescription}
            onChange={(event) => setDraftDescription(event.target.value)}
            fullWidth
            multiline
            minRows={2}
            disabled={updateState.isLoading}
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
              variant="h4"
              sx={{
                fontWeight: 700,
                lineHeight: 1.2,
                fontSize: { xs: '1.5rem', sm: '2.125rem' },
                overflowWrap: 'anywhere',
              }}
            >
              {list.name}
            </Typography>
            {list.description && (
              <Typography
                color="text.secondary"
                sx={{ mt: 1.25, whiteSpace: 'pre-wrap', maxWidth: '68ch', lineHeight: 1.6 }}
              >
                {list.description}
              </Typography>
            )}
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.25 }}>
              {titleCount(t, items.length)}
            </Typography>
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
        <Autocomplete
          options={available}
          value={null}
          inputValue={query}
          onInputChange={(_event, value, reason) => {
            if (reason === 'reset') return;
            setQuery(value);
          }}
          onChange={(_event, item) => {
            if (item) add(item.id);
          }}
          getOptionKey={(item) => item.id}
          getOptionLabel={(item) => mediaDisplayTitle(item)}
          filterOptions={(options, state) => fuzzyFilter(options, state.inputValue, mediaDisplayTitle)}
          isOptionEqualToValue={(option, value) => option.id === value.id}
          disabled={addState.isLoading}
          autoHighlight
          blurOnSelect
          clearOnBlur={false}
          noOptionsText={
            libraryLoading
              ? t('lists.loadingLibrary')
              : library.length === 0
                ? t('lists.libraryEmpty')
                : available.length === 0
                  ? t('lists.allInList')
                  : t('lists.noMatches')
          }
          slotProps={{ listbox: { sx: { maxHeight: 320 } } }}
          renderOption={(props, option) => {
            const { key, ...optionProps } = props;
            return (
              <Box
                component="li"
                key={key}
                {...optionProps}
                sx={{ display: 'flex', gap: 1.5, alignItems: 'center', minHeight: 56 }}
              >
                <Box
                  sx={{
                    width: 32,
                    height: 48,
                    borderRadius: 0.75,
                    overflow: 'hidden',
                    flexShrink: 0,
                    backgroundColor: palette.paper,
                  }}
                >
                  <MediaCover
                    src={option.poster_path}
                    title={mediaDisplayTitle(option)}
                    mediaType={option.media_type}
                    decorative
                  />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography noWrap sx={{ fontWeight: 600 }}>
                    {mediaDisplayTitle(option)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {mediaTypeLabel(t, option.media_type)} · {statusLabel(t, option.status)}
                  </Typography>
                </Box>
              </Box>
            );
          }}
          renderInput={(params) => (
            <TextField
              {...params}
              size="small"
              placeholder={t('lists.searchToAdd')}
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
      )}

      {metaError && <Alert severity="error">{metaError}</Alert>}
      {libraryError && editingEnabled && <Alert severity="error">{libraryError}</Alert>}
      {actionError && (
        <Alert severity="error" onClose={() => setActionError(null)}>
          {actionError}
        </Alert>
      )}

      {items.length === 0 && (
        <Typography color="text.secondary">
          {editingEnabled
            ? t('lists.emptyEditable')
            : t('lists.emptyReadOnly')}
        </Typography>
      )}

      {items.length > 0 && editingEnabled && (
        <Stack spacing={1} role="list" aria-label={t('lists.entriesAria', { name: list.name })}>
          {items.map((item, index) => {
            const title = mediaDisplayTitle(item.entry);
            const statusStyle = getStatusColor(item.entry.status);
            const dragging = dragIndex === index;
            const dropTarget = overIndex === index && dragIndex !== null && dragIndex !== index;
            return (
              <Box
                key={item.id}
                role="listitem"
                onClick={() => dispatch(openEditMediaModal(item.entry))}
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
                  color="text.secondary"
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
                  }}
                >
                  <MediaCover
                    src={item.entry.poster_path}
                    title={title}
                    mediaType={item.entry.media_type}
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
                    <Typography variant="caption" color="text.secondary" noWrap>
                      {mediaTypeLabel(t, item.entry.media_type)}
                      {' · '}
                      <Box component="span" sx={{ color: statusStyle.color }}>
                        {statusLabel(t, item.entry.status)}
                      </Box>
                    </Typography>
                    {item.entry.rating != null && (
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
                  }}
                  onClick={(event) => event.stopPropagation()}
                >
                  <IconButton
                    size="small"
                    aria-label={t('lists.moveUpAria', { title })}
                    disabled={busy || index === 0}
                    onClick={() => move(index, index - 1)}
                  >
                    <KeyboardArrowUpIcon fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    aria-label={t('lists.moveDownAria', { title })}
                    disabled={busy || index === items.length - 1}
                    onClick={() => move(index, index + 1)}
                  >
                    <KeyboardArrowDownIcon fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    aria-label={t('lists.removeAria', { title })}
                    disabled={removeState.isLoading}
                    onClick={() => remove(item.id)}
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
                <MediaCard
                  item={item.entry}
                  onClick={() => dispatch(openEditMediaModal(item.entry))}
                />
              </Box>
            </Grid>
          ))}
        </Grid>
      )}
    </Stack>
  );
}

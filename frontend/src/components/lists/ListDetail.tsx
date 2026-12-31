'use client';

import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Grid,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import { EmptyState } from '@/components/common/EmptyState';
import { MediaCard } from '@/components/media/MediaCard';
import { useT } from '@/i18n';
import {
  AddIcon,
  ArrowBackIcon,
  CheckIcon,
  DeleteOutlinedIcon,
  EditOutlinedIcon,
  FormatListBulletedOutlinedIcon,
  MoreHorizIcon,
} from '@/lib/icons';
import { visuallyHidden } from '@/lib/theme';
import { useCloseOnBack } from '@/lib/useCloseOnBack';
import { useRemoveMediaListItemMutation, useReorderMediaListMutation } from '@/redux/api';
import { useAppDispatch } from '@/redux/hooks';
import { openEditMediaModal } from '@/redux/slices/mediaModalSlice';
import { unifiedStatusLabel } from '@/types/media';
import { listItemTitle, type MediaList, type MediaListItem } from '@/types/lists';
import { getApiErrorMessage } from '@/utils/apiError';
import { AddTitlesDialog } from './AddTitlesDialog';
import { ListRows } from './ListRows';
import { MissingCard } from './MissingCard';
import { TitleCount } from './TitleCount';
import { useAddMissing } from './useAddMissing';

const VIEW_COLS = { xs: 4, sm: 3, md: 3, lg: 2.4, xl: 2 } as const;

function moveItem(items: MediaListItem[], from: number, to: number): MediaListItem[] {
  const next = items.slice();
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

// One list; the parent mounts it anew for every list.
export function ListDetail({
  list,
  readOnly,
  onBack,
  onRename,
  onDelete,
}: {
  list: MediaList;
  readOnly: boolean;
  // To the overview of all lists, which phones show on its own.
  onBack: () => void;
  onRename: () => void;
  onDelete: () => void;
}) {
  const dispatch = useAppDispatch();
  const t = useT();
  const { addMissing, loadingId } = useAddMissing();
  const [arranging, setArranging] = useState(false);
  const [adding, setAdding] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [removeItem, removeState] = useRemoveMediaListItemMutation();
  const [reorder, reorderState] = useReorderMediaListMutation();
  // What just changed, for screen readers.
  const [announcement, setAnnouncement] = useState('');

  const { items } = list;
  const editing = arranging && !readOnly && items.length > 0;
  const closeMenu = () => setMenuAnchor(null);
  useCloseOnBack(menuAnchor !== null, closeMenu);

  const move = (from: number, to: number) => {
    const next = moveItem(items, from, to);
    setActionError(null);
    setAnnouncement(t('lists.movedTo', { title: listItemTitle(next[to]), position: to + 1, count: next.length }));
    void reorder({ listId: list.id, itemIds: next.map((item) => item.id) })
      .unwrap()
      .catch((error: unknown) => setActionError(getApiErrorMessage(error, t('lists.reorderFailed'), t)));
  };

  const remove = (item: MediaListItem) => {
    if (removeState.isLoading) return;
    setActionError(null);
    void removeItem({ listId: list.id, itemId: item.id })
      .unwrap()
      .then(() => setAnnouncement(t('lists.removed', { title: listItemTitle(item) })))
      .catch((error: unknown) => setActionError(getApiErrorMessage(error, t('lists.removeFailed'), t)));
  };

  return (
    <Stack spacing={2.5}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 2 }}>
        <Box sx={{ flex: '1 1 260px', minWidth: 0, display: 'flex', gap: 1 }}>
          <IconButton
            aria-label={t('lists.backToLists')}
            onClick={onBack}
            sx={{ display: { md: 'none' }, width: 40, height: 40, mt: -0.75, ml: -1, flexShrink: 0 }}
          >
            <ArrowBackIcon />
          </IconButton>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              component="h2"
              variant="h5"
              sx={{ fontWeight: 700, lineHeight: 1.2, fontSize: '1.5rem', overflowWrap: 'anywhere' }}
            >
              {list.name}
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mt: 0.75 }}>
              <TitleCount items={items} />
            </Typography>
            {list.description && (
              <Typography
                variant="body2"
                color="textSecondary"
                sx={{ mt: 1, whiteSpace: 'pre-wrap', maxWidth: '68ch', lineHeight: 1.6 }}
              >
                {list.description}
              </Typography>
            )}
          </Box>
        </Box>
        {!readOnly && (
          <Box sx={{ display: 'flex', gap: 1, flexShrink: 0, width: { xs: '100%', sm: 'auto' } }}>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setAdding(true)}
              sx={{ minHeight: 40, flex: { xs: 1, sm: 'none' } }}
            >
              {t('lists.add')}
            </Button>
            {items.length > 0 && (
              <Button
                variant="outlined"
                aria-pressed={editing}
                startIcon={editing ? <CheckIcon /> : <EditOutlinedIcon />}
                onClick={() => setArranging(!editing)}
                // Both labels fit, so nothing moves when it is pressed.
                sx={{ minHeight: 40, minWidth: 128, flex: { xs: 1, sm: 'none' } }}
              >
                {editing ? t('lists.done') : t('common.edit')}
              </Button>
            )}
            <IconButton
              aria-label={t('lists.more')}
              aria-haspopup="menu"
              onClick={(event) => setMenuAnchor(event.currentTarget)}
              sx={{ width: 40, height: 40 }}
            >
              <MoreHorizIcon />
            </IconButton>
            <Menu
              anchorEl={menuAnchor}
              open={menuAnchor !== null}
              onClose={closeMenu}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
              <MenuItem
                onClick={() => {
                  closeMenu();
                  onRename();
                }}
              >
                <ListItemIcon>
                  <EditOutlinedIcon fontSize="small" />
                </ListItemIcon>
                {t('lists.rename')}
              </MenuItem>
              <MenuItem
                onClick={() => {
                  closeMenu();
                  onDelete();
                }}
                sx={{ color: 'error.main' }}
              >
                <ListItemIcon sx={{ color: 'inherit' }}>
                  <DeleteOutlinedIcon fontSize="small" />
                </ListItemIcon>
                {t('lists.delete')}
              </MenuItem>
            </Menu>
          </Box>
        )}
      </Box>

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
          icon={FormatListBulletedOutlinedIcon}
          title={t('lists.emptyList')}
          text={!readOnly && t('lists.emptyEditable')}
        />
      )}

      {editing && (
        <ListRows
          items={items}
          label={t('lists.entriesAria', { name: list.name })}
          busy={reorderState.isLoading || removeState.isLoading}
          onMove={move}
          onRemove={remove}
        />
      )}

      {!editing && items.length > 0 && (
        <Grid container spacing={{ xs: 1.25, sm: 2 }}>
          {items.map((item, index) => (
            <Grid key={item.id} size={VIEW_COLS}>
              <Box sx={{ position: 'relative' }}>
                <Box
                  aria-hidden
                  sx={{
                    position: 'absolute',
                    top: 6,
                    left: 6,
                    zIndex: 2,
                    minWidth: 26,
                    height: 26,
                    px: 0.75,
                    borderRadius: 999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'rgba(0,0,0,0.78)',
                    color: '#fff',
                    fontSize: '0.8125rem',
                    fontWeight: 700,
                    lineHeight: 1,
                    fontVariantNumeric: 'tabular-nums',
                    pointerEvents: 'none',
                  }}
                >
                  {index + 1}
                </Box>
                {item.entry ? (
                  <MediaCard
                    item={item.entry}
                    onClick={() => dispatch(openEditMediaModal(item.entry))}
                    grayed={['Queue', 'Wishlist'].includes(unifiedStatusLabel(item.entry.status))}
                  />
                ) : (
                  <MissingCard
                    missing={item.missing}
                    loading={loadingId === item.missing.external_id}
                    onAdd={readOnly ? undefined : () => void addMissing(item.missing)}
                  />
                )}
              </Box>
            </Grid>
          ))}
        </Grid>
      )}

      {!readOnly && <AddTitlesDialog list={list} open={adding} onClose={() => setAdding(false)} />}
    </Stack>
  );
}

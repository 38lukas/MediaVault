'use client';

import { useId, useState } from 'react';
import { Box, ButtonBase, Checkbox, ListItemText, Menu, MenuItem, Typography } from '@mui/material';
import { EmptyState } from '@/components/common/EmptyState';
import { Loader } from '@/components/layout/Loader';
import { useT } from '@/i18n';
import { ExpandMoreIcon } from '@/lib/icons';
import { useCloseOnBack } from '@/lib/useCloseOnBack';
import { useAddMediaListItemMutation, useGetMediaListsQuery, useRemoveMediaListItemMutation } from '@/redux/api';
import { listsEndpoints } from '@/redux/api/listsEndpoints';
import type { MediaList } from '@/types/lists';
import { getApiErrorMessage } from '@/utils/apiError';
import { quietLineSx } from './quietLine';

// Quiet line that puts the entry on the user's lists; a click on a list is saved at once.
export function EntryLists({ entryId }: { entryId: number }) {
  const t = useT();
  const id = useId();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const open = Boolean(anchor);
  const close = () => setAnchor(null);
  useCloseOnBack(open, close);
  // Lists carry all their entries, so they are only loaded when asked for; the names show once they are known.
  const { isError: loadFailed, error: loadError } = useGetMediaListsQuery(undefined, { skip: !open });
  const { data: lists } = listsEndpoints.endpoints.getMediaLists.useQueryState();
  const [addItem, addState] = useAddMediaListItemMutation();
  const [removeItem, removeState] = useRemoveMediaListItemMutation();
  const busy = addState.isLoading || removeState.isLoading;
  const error = addState.error ?? removeState.error;

  const itemOf = (list: MediaList) => list.items.find((item) => item.entry?.id === entryId);
  const names = lists?.filter(itemOf).map((list) => list.name) ?? [];

  const toggle = (list: MediaList) => {
    if (busy) return;
    addState.reset();
    removeState.reset();
    const item = itemOf(list);
    if (item) void removeItem({ listId: list.id, itemId: item.id });
    else void addItem({ listId: list.id, entryId });
  };

  return (
    <Box>
      <ButtonBase
        id={id}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={{ ...quietLineSx, maxWidth: '100%' }}
      >
        <Typography component="span" variant="caption" sx={{ fontWeight: 600 }}>
          {t('modal.lists')}
        </Typography>
        {names.length > 0 && (
          <Typography component="span" variant="caption" noWrap sx={{ minWidth: 0 }}>
            {names.join(', ')}
          </Typography>
        )}
        <ExpandMoreIcon sx={{ fontSize: 18 }} />
      </ButtonBase>
      <Menu
        open={open}
        anchorEl={anchor}
        onClose={close}
        slotProps={{ list: { 'aria-labelledby': id }, paper: { sx: { minWidth: 220, maxHeight: 320 } } }}
      >
        {error || (loadFailed && !lists) ? (
          <Typography role="alert" variant="body2" sx={{ color: 'error.main', px: 2, py: 1 }}>
            {getApiErrorMessage(error ?? loadError, t('modal.listsFailed'), t)}
          </Typography>
        ) : null}
        {!lists && !loadFailed && <Loader size="inline" label={t('common.loading')} />}
        {lists?.length === 0 && <EmptyState small title={t('modal.listsNone')} />}
        {lists?.map((list) => {
          const checked = Boolean(itemOf(list));
          return (
            <MenuItem key={list.id} role="menuitemcheckbox" aria-checked={checked} onClick={() => toggle(list)} sx={{ pl: 1 }}>
              <Checkbox size="small" checked={checked} tabIndex={-1} disableRipple aria-hidden sx={{ p: 0.75, mr: 0.5 }} />
              <ListItemText primary={list.name} slotProps={{ primary: { noWrap: true, variant: 'body2' } }} />
            </MenuItem>
          );
        })}
      </Menu>
    </Box>
  );
}

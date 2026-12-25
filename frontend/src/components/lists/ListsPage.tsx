'use client';

import { useState } from 'react';
import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadError } from '@/components/common/LoadError';
import { SectionDivider } from '@/components/common/SectionDivider';
import { SideNavItem } from '@/components/common/SideNavItem';
import { AddIcon, FormatListBulletedOutlinedIcon } from '@/lib/icons';
import { panelSx } from '@/lib/theme';
import { useAppSelector } from '@/redux/hooks';
import {
  useCreateMediaListMutation,
  useDeleteMediaListMutation,
  useGetMediaListsQuery,
  useUpdateMediaListMutation,
} from '@/redux/api';
import type { MediaList } from '@/types/lists';
import { getApiErrorMessage } from '@/utils/apiError';
import { useT } from '@/i18n';
import { ListDetail } from './ListDetail';
import { ListFormDialog } from './ListFormDialog';
import { TitleCount } from './TitleCount';
import { useOpenList } from './useOpenList';

// Lists page: all lists beside the open one; phones show one of the two at a time.
export function ListsPage() {
  const t = useT();
  const username = useAppSelector((state) => state.auth.username);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const readOnly = Boolean(viewingAs);

  const {
    data: lists = [],
    isLoading,
    isSuccess,
    isError,
    error,
    refetch,
  } = useGetMediaListsQuery(undefined, { skip: !username });

  const { id: openId, open: openList, back, setId, oneColumn } = useOpenList();
  // The list being renamed, or "new".
  const [form, setForm] = useState<MediaList | 'new' | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  // Kept apart from the selection, which moves on as soon as the list is gone.
  const [deleting, setDeleting] = useState<MediaList | null>(null);

  const [createList, createState] = useCreateMediaListMutation();
  const [updateList, updateState] = useUpdateMediaListMutation();
  const [deleteList, deleteState] = useDeleteMediaListMutation();

  const opened = lists.find((list) => String(list.id) === openId);
  // Also the first one when the list in the address was deleted.
  const selected = opened ?? lists.at(0);
  const saving = createState.isLoading || updateState.isLoading;

  const openForm = (target: MediaList | 'new') => {
    setFormName(target === 'new' ? '' : target.name);
    setFormDescription(target === 'new' ? '' : (target.description ?? ''));
    setFormError(null);
    setForm(target);
    setFormOpen(true);
  };

  const saveForm = async () => {
    const body = {
      name: formName.trim(),
      description: formDescription.trim() || null,
    };
    if (!form || !body.name || saving) return;
    setFormError(null);
    try {
      if (form === 'new') setId(String((await createList(body).unwrap()).id));
      else await updateList({ id: form.id, body }).unwrap();
      setFormOpen(false);
    } catch (saveError) {
      setFormError(getApiErrorMessage(saveError, t(form === 'new' ? 'lists.createFailed' : 'lists.updateFailed'), t));
    }
  };

  const confirmDelete = () => {
    if (!deleting || deleteState.isLoading) return;
    void deleteList(deleting.id)
      .unwrap()
      .then(() => {
        setDeleteOpen(false);
        setId(null);
      })
      .catch(() => {
        setDeleteOpen(false);
      });
  };

  return (
    <>
      <SectionDivider
        level="page"
        label={t('lists.title')}
        endAction={
          !readOnly &&
          lists.length > 0 && (
            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon />}
              onClick={() => openForm('new')}
              sx={{ minHeight: { xs: 40, sm: 'auto' } }}
            >
              {t('lists.new')}
            </Button>
          )
        }
      />
      <Stack spacing={2.5}>
        {isError && (
          <LoadError message={getApiErrorMessage(error, t('lists.loadFailed'), t)} onRetry={refetch} />
        )}

        {deleteState.isError && (
          <Alert severity="error">
            {getApiErrorMessage(deleteState.error, t('lists.deleteFailed'), t)}
          </Alert>
        )}

        {isLoading && (
          <Loader label={t('loading.lists')} />
        )}

        {isSuccess && !selected && (
          <EmptyState
            icon={FormatListBulletedOutlinedIcon}
            title={t('lists.noLists')}
            text={!readOnly && t('lists.createHint')}
            action={
              !readOnly && (
                <Button variant="contained" startIcon={<AddIcon />} onClick={() => openForm('new')}>
                  {t('lists.new')}
                </Button>
              )
            }
          />
        )}

        {selected && (
          <Box
            sx={{
              display: 'flex',
              gap: 2.5,
              alignItems: 'flex-start',
            }}
          >
            <Box
              component="nav"
              aria-label={t('lists.title')}
              sx={{
                ...panelSx,
                display: { xs: opened ? 'none' : 'block', md: 'block' },
                width: { xs: '100%', md: 280 },
                flexShrink: 0,
                p: 1.25,
                // Scrolls on its own beside the open list, so both stay in view with many lists.
                position: { md: 'sticky' },
                top: { md: 16 },
                maxHeight: { md: 'calc(100dvh - 32px)' },
                overflowY: { md: 'auto' },
              }}
            >
              <Stack spacing={0.5}>
                {lists.map((list) => (
                  <SideNavItem
                    key={list.id}
                    label={list.name}
                    selected={list.id === (oneColumn ? opened : selected)?.id}
                    onClick={() => openList(String(list.id))}
                  >
                    <Typography component="span" variant="caption" color="textSecondary">
                      <TitleCount items={list.items} />
                    </Typography>
                  </SideNavItem>
                ))}
              </Stack>
            </Box>

            <Box
              sx={{
                ...panelSx,
                display: { xs: opened ? 'block' : 'none', md: 'block' },
                flex: 1,
                minWidth: 0,
                p: { xs: 2, sm: 2.5 },
              }}
            >
              <ListDetail
                key={selected.id}
                list={selected}
                readOnly={readOnly}
                onBack={back}
                onRename={() => openForm(selected)}
                onDelete={() => {
                  setDeleting(selected);
                  setDeleteOpen(true);
                }}
              />
            </Box>
          </Box>
        )}

        <ListFormDialog
          open={formOpen}
          title={form === 'new' ? t('lists.new') : t('lists.rename')}
          submitLabel={form === 'new' ? t('lists.create') : t('common.save')}
          name={formName}
          description={formDescription}
          pending={saving}
          error={formError}
          onNameChange={setFormName}
          onDescriptionChange={setFormDescription}
          onClose={() => setFormOpen(false)}
          onSubmit={() => void saveForm()}
        />

        <ConfirmDialog
          open={deleteOpen}
          title={t('lists.deleteTitle')}
          text={t('lists.deleteConfirm', { name: deleting?.name ?? '' })}
          cancelLabel={t('common.cancel')}
          confirmLabel={deleteState.isLoading ? t('lists.deleting') : t('common.delete')}
          pending={deleteState.isLoading}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={confirmDelete}
        />
      </Stack>
    </>
  );
}

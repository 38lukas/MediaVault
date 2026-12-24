'use client';

import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Stack,
  Typography,
} from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadError } from '@/components/common/LoadError';
import { SectionDivider } from '@/components/common/SectionDivider';
import { SideNavItem } from '@/components/common/SideNavItem';
import { AddIcon, FormatListBulletedOutlinedIcon } from '@/lib/icons';
import { panelSx } from '@/lib/theme';
import { useUrlParam } from '@/lib/useUrlParam';
import { useAppSelector } from '@/redux/hooks';
import {
  useCreateMediaListMutation,
  useDeleteMediaListMutation,
  useGetMediaEntriesQuery,
  useGetMediaListsQuery,
  useUpdateMediaListMutation,
} from '@/redux/api';
import type { MediaList } from '@/types/lists';
import { getApiErrorMessage } from '@/utils/apiError';
import { useT } from '@/i18n';
import { ListDetail } from './ListDetail';
import { ListFormDialog } from './ListFormDialog';
import { titleCount } from './titleCount';

// Lists page: create named collections and order library entries inside them.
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
  const entriesQuery = useGetMediaEntriesQuery(undefined, { skip: !username || readOnly });

  const [selectedParam, setSelectedParam] = useUrlParam('list');
  const [formMode, setFormMode] = useState<'create' | null>(null);
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  // Kept apart from the selection, which moves on as soon as the list is gone.
  const [deleting, setDeleting] = useState<MediaList | null>(null);

  const [createList, createState] = useCreateMediaListMutation();
  const [updateList, updateState] = useUpdateMediaListMutation();
  const [deleteList, deleteState] = useDeleteMediaListMutation();

  const selected =
    // Also the first one when the list in the address was deleted.
    lists.find((list) => String(list.id) === selectedParam) ?? lists.at(0);
  const saving = createState.isLoading;
  const libraryError = entriesQuery.isError
    ? getApiErrorMessage(entriesQuery.error, t('lists.libraryLoadFailed'), t)
    : null;

  const openCreate = () => {
    setFormName('');
    setFormDescription('');
    setFormError(null);
    setFormMode('create');
  };

  const saveForm = () => {
    const body = {
      name: formName.trim(),
      description: formDescription.trim() || null,
    };
    if (!body.name || saving) return;
    setFormError(null);

    if (formMode === 'create') {
      void createList(body)
        .unwrap()
        .then((created) => {
          setSelectedParam(String(created.id));
          setFormMode(null);
        })
        .catch((saveError: unknown) => {
          setFormError(getApiErrorMessage(saveError, t('lists.createFailed'), t));
        });
    }
  };

  const confirmDelete = () => {
    if (!deleting || deleteState.isLoading) return;
    void deleteList(deleting.id)
      .unwrap()
      .then(() => {
        setDeleteOpen(false);
        setSelectedParam(null);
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
              onClick={openCreate}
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

        {updateState.isError && (
          <Alert severity="error">
            {getApiErrorMessage(updateState.error, t('lists.updateFailed'), t)}
          </Alert>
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
                <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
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
              flexDirection: { xs: 'column', md: 'row' },
              gap: 2.5,
              alignItems: 'stretch',
            }}
          >
            <Box
              sx={{
                width: { xs: '100%', md: 280 },
                flexShrink: 0,
                ...panelSx,
                p: 1.25,
                alignSelf: { xs: 'stretch', md: 'flex-start' },
                maxHeight: { xs: '35vh', md: 'none' },
                overflowY: 'auto',
              }}
            >
              <Stack spacing={0.5}>
                {lists.map((list) => {
                  const active = selected.id === list.id;
                  return (
                    <SideNavItem
                      key={list.id}
                      label={list.name}
                      selected={active}
                      onClick={() => setSelectedParam(String(list.id))}
                    >
                      <Typography component="span" variant="caption" color="textSecondary">
                        {titleCount(t, list.items.length)}
                      </Typography>
                    </SideNavItem>
                  );
                })}
              </Stack>
            </Box>

            <Box
              sx={{
                flex: 1,
                minWidth: 0,
                ...panelSx,
                p: { xs: 2, sm: 2.5 },
              }}
            >
              <ListDetail
                key={selected.id}
                list={selected}
                library={entriesQuery.data ?? []}
                libraryLoading={entriesQuery.isLoading}
                libraryError={libraryError}
                readOnly={readOnly}
                onSave={(body) => void updateList({ id: selected.id, body })}
                onDelete={() => {
                  setDeleting(selected);
                  setDeleteOpen(true);
                }}
              />
            </Box>
          </Box>
        )}

        <ListFormDialog
          open={formMode !== null}
          title={t('lists.new')}
          submitLabel={t('lists.create')}
          name={formName}
          description={formDescription}
          pending={saving}
          error={formError}
          onNameChange={setFormName}
          onDescriptionChange={setFormDescription}
          onClose={() => setFormMode(null)}
          onSubmit={saveForm}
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

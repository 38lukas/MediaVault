'use client';

import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { SectionDivider } from '@/components/common/SectionDivider';
import { AddIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useAppSelector } from '@/redux/hooks';
import {
  useCreateMediaListMutation,
  useDeleteMediaListMutation,
  useGetMediaEntriesQuery,
  useGetMediaListsQuery,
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
    isError,
    error,
  } = useGetMediaListsQuery(undefined, { skip: !username });
  const entriesQuery = useGetMediaEntriesQuery(undefined, { skip: !username || readOnly });

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [createdList, setCreatedList] = useState<MediaList | null>(null);
  const [formMode, setFormMode] = useState<'create' | null>(null);
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const [createList, createState] = useCreateMediaListMutation();
  const [deleteList, deleteState] = useDeleteMediaListMutation();

  const visibleLists =
    createdList && !lists.some((list) => list.id === createdList.id)
      ? [...lists, createdList]
      : lists;
  const selected =
    visibleLists.find((list) => list.id === selectedId) ??
    (selectedId == null ? visibleLists[0] ?? null : null);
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
          setCreatedList(created);
          setSelectedId(created.id);
          setFormMode(null);
        })
        .catch((saveError: unknown) => {
          setFormError(getApiErrorMessage(saveError, t('lists.createFailed'), t));
        });
    }
  };

  const confirmDelete = () => {
    if (!selected || deleteState.isLoading) return;
    const removedId = selected.id;
    void deleteList(removedId)
      .unwrap()
      .then(() => {
        setDeleteOpen(false);
        setCreatedList((current) => (current?.id === removedId ? null : current));
        setSelectedId((current) => (current === removedId ? null : current));
      })
      .catch(() => {
        setDeleteOpen(false);
      });
  };

  return (
    <>
      <SectionDivider
        label={t('lists.title')}
        endAction={
          !readOnly && (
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
          <Alert severity="error">{getApiErrorMessage(error, t('lists.loadFailed'), t)}</Alert>
        )}

        {deleteState.isError && (
          <Alert severity="error">
            {getApiErrorMessage(deleteState.error, t('lists.deleteFailed'), t)}
          </Alert>
        )}

        {isLoading && (
          <Loader label={t('loading.lists')} />
        )}

        {!isLoading && (!isError || lists.length > 0) && (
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
                border: `1px solid ${palette.border}`,
                borderRadius: 2,
                backgroundColor: palette.surface,
                p: 1.25,
                alignSelf: { xs: 'stretch', md: 'flex-start' },
                maxHeight: { xs: '35vh', md: 'none' },
                overflowY: 'auto',
              }}
            >
              {visibleLists.length === 0 && (
                <Typography color="text.secondary" sx={{ px: 1, py: 1.5 }}>
                  {readOnly
                    ? t('lists.noLists')
                    : t('lists.noListsEditable')}
                </Typography>
              )}
              <Stack spacing={0.5}>
                {visibleLists.map((list) => {
                  const active = selected?.id === list.id;
                  return (
                    <Button
                      key={list.id}
                      onClick={() => setSelectedId(list.id)}
                      aria-current={active ? 'true' : undefined}
                      sx={{
                        justifyContent: 'flex-start',
                        textAlign: 'left',
                        px: 1.5,
                        py: 1,
                        minHeight: 44,
                        color: active ? palette.primary : 'text.primary',
                        backgroundColor: active ? palette.selectedBg : 'transparent',
                        border: `1px solid ${active ? palette.primary : 'transparent'}`,
                      }}
                    >
                      <Box sx={{ minWidth: 0, width: '100%' }}>
                        <Typography noWrap sx={{ fontWeight: 600 }}>
                          {list.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {titleCount(t, list.items.length)}
                        </Typography>
                      </Box>
                    </Button>
                  );
                })}
              </Stack>
            </Box>

            <Box
              sx={{
                flex: 1,
                minWidth: 0,
                border: `1px solid ${palette.border}`,
                borderRadius: 2,
                backgroundColor: palette.surface,
                p: { xs: 2, sm: 2.5 },
              }}
            >
              {selected ? (
                <ListDetail
                  list={selected}
                  library={entriesQuery.data ?? []}
                  libraryLoading={entriesQuery.isLoading}
                  libraryError={libraryError}
                  readOnly={readOnly}
                  onDelete={() => setDeleteOpen(true)}
                />
              ) : (
                <Typography color="text.secondary">
                  {selectedId == null
                    ? t('lists.createHint')
                    : t('lists.loadingList')}
                </Typography>
              )}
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

        <Dialog open={deleteOpen} onClose={deleteState.isLoading ? undefined : () => setDeleteOpen(false)}>
          <DialogTitle>{t('lists.deleteTitle')}</DialogTitle>
          <DialogContent>
            <DialogContentText>
              {selected
                ? t('lists.deleteConfirm', { name: selected.name })
                : t('lists.deleteConfirmGeneric')}
            </DialogContentText>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2, flexWrap: 'wrap', gap: 1 }}>
            <Button onClick={() => setDeleteOpen(false)} disabled={deleteState.isLoading}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="contained"
              color="error"
              onClick={confirmDelete}
              disabled={deleteState.isLoading}
            >
              {deleteState.isLoading ? t('lists.deleting') : t('common.delete')}
            </Button>
          </DialogActions>
        </Dialog>
      </Stack>
    </>
  );
}

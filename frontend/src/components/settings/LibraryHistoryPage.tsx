'use client';

import { useState } from 'react';
import { Alert, Box, Button, ButtonBase, Typography } from '@mui/material';
import { LoadError } from '@/components/common/LoadError';
import { PillSelect } from '@/components/common/PillSelect';
import { Loader } from '@/components/layout/Loader';
import { useLocale, useT } from '@/i18n';
import { mediaTypeLabel } from '@/i18n/labels';
import { AddIcon, DeleteOutlinedIcon, ReplayIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useGetDeletedEntriesQuery, useGetMediaEntriesQuery, useRestoreMediaEntryMutation } from '@/redux/api';
import { useAppDispatch } from '@/redux/hooks';
import { openEditMediaModal } from '@/redux/slices/mediaModalSlice';
import { formatMediaTitle, type DeletedEntry, type MediaItem } from '@/types/media';
import { getApiErrorMessage } from '@/utils/apiError';
import { Poster } from './libraryCheck/parts';
import { SettingGroup } from './parts';

const DAYS_SHOWN = 90; // As long as the server keeps deleted entries (services/deleted_entries.py).
const PAGE_SIZE = 50;
const KINDS = ['all', 'added', 'deleted'] as const;

type Kind = (typeof KINDS)[number];

interface HistoryItem {
  key: string;
  kind: 'added' | 'deleted';
  at: Date;
  item: MediaItem | DeletedEntry;
  entry?: MediaItem; // Still in the library: opens on a click.
  deletedId?: number;
}

const titleKey = (item: MediaItem | DeletedEntry) => `${item.external_id}|${item.season_number ?? ''}`;

// Newest first. An entry that was added and deleted shows up twice.
function buildHistory(entries: MediaItem[], deleted: DeletedEntry[], since: number): HistoryItem[] {
  const added = [
    ...entries.map((entry) => ({ key: `added-${entry.id}`, item: entry, entry })),
    ...deleted.map((item) => ({ key: `added-deleted-${item.id}`, item, entry: undefined })),
  ].flatMap(({ key, item, entry }): HistoryItem[] =>
    item.created_at ? [{ key, kind: 'added', at: new Date(item.created_at), item, entry }] : [],
  );
  const removed = deleted.map(
    (item): HistoryItem => ({
      key: `deleted-${item.id}`,
      kind: 'deleted',
      at: new Date(item.deleted_at),
      item,
      deletedId: item.id,
    }),
  );
  return [...added, ...removed]
    .filter(({ at }) => at.getTime() >= since)
    .sort((a, b) => b.at.getTime() - a.at.getTime());
}

function HistoryRow({
  row,
  inLibrary,
  restoring,
  disabled,
  onRestore,
}: {
  row: HistoryItem;
  inLibrary: boolean;
  restoring: boolean;
  disabled: boolean;
  onRestore: (id: number) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const dispatch = useAppDispatch();
  const { item, entry, kind, deletedId } = row;
  const title = formatMediaTitle(item.title, item.season_name);
  const Icon = kind === 'added' ? AddIcon : DeleteOutlinedIcon;
  const time = row.at.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });

  const body = (
    <>
      <Poster src={item.poster_path} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        <Typography
          variant="caption"
          component="div"
          sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'text.secondary' }}
        >
          <Icon sx={{ fontSize: 15, color: kind === 'added' ? palette.primary : 'error.main' }} />
          {[t(`settings.history.${kind}`), mediaTypeLabel(t, item.media_type), time].join(' · ')}
        </Typography>
      </Box>
    </>
  );
  const layout = { flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 1.5, px: 1, py: 0.75 };

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.25 }}>
      {entry ? (
        <ButtonBase
          onClick={() => dispatch(openEditMediaModal(entry))}
          sx={{
            ...layout,
            justifyContent: 'flex-start',
            borderRadius: 1.5,
            textAlign: 'left',
            fontFamily: 'inherit',
            transition: 'background-color 150ms',
            '&:hover': { backgroundColor: palette.fieldBg },
            '&.Mui-focusVisible': { outline: `2px solid ${palette.primary}`, outlineOffset: -2 },
          }}
        >
          {body}
        </ButtonBase>
      ) : (
        <Box sx={layout}>{body}</Box>
      )}
      {deletedId != null &&
        (inLibrary ? (
          <Typography variant="caption" sx={{ flexShrink: 0, maxWidth: 110, textAlign: 'right', color: 'text.secondary' }}>
            {t('settings.history.back')}
          </Typography>
        ) : (
          <Button
            size="small"
            variant="outlined"
            startIcon={<ReplayIcon />}
            loading={restoring}
            loadingPosition="start"
            disabled={disabled}
            aria-label={`${t('settings.history.restore')}: ${title}`}
            onClick={() => onRestore(deletedId)}
            // Phones need the room for the title.
            sx={{ flexShrink: 0, '& .MuiButton-startIcon': { display: { xs: 'none', sm: 'inherit' } } }}
          >
            {t('settings.history.restore')}
          </Button>
        ))}
    </Box>
  );
}

// What was added to the library and deleted from it lately; deleted entries can be restored.
export function LibraryHistoryPage() {
  const t = useT();
  const locale = useLocale();
  const [kind, setKind] = useState<Kind>('all');
  const [shown, setShown] = useState(PAGE_SIZE);
  const [since] = useState(() => Date.now() - DAYS_SHOWN * 24 * 60 * 60 * 1000);
  const entries = useGetMediaEntriesQuery();
  const deleted = useGetDeletedEntriesQuery();
  const [restore, restoring] = useRestoreMediaEntryMutation();

  if (!entries.data || !deleted.data) {
    const failed = [entries, deleted].filter((query) => query.isError && !query.isFetching);
    return failed.length > 0 ? (
      <LoadError message={t('settings.history.loadFailed')} onRetry={() => failed.forEach((query) => void query.refetch())} />
    ) : (
      <Loader label={t('settings.history.loading')} size="section" />
    );
  }

  const inLibrary = new Set(entries.data.map(titleKey));
  const rows = buildHistory(entries.data, deleted.data, since).filter((row) => kind === 'all' || row.kind === kind);
  const days = new Map<string, HistoryItem[]>();
  for (const row of rows.slice(0, shown)) {
    const day = row.at.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
    days.set(day, [...(days.get(day) ?? []), row]);
  }

  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, mt: 2 }}>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('settings.history.range', { days: DAYS_SHOWN })}
        </Typography>
        <PillSelect<Kind>
          value={kind}
          ariaLabel={t('settings.history.filter')}
          options={KINDS.map((value) => ({ value, label: t(`settings.history.${value}`) }))}
          onChange={(value) => {
            setKind(value);
            setShown(PAGE_SIZE);
          }}
        />
      </Box>
      {restoring.isError && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {getApiErrorMessage(restoring.error, t('settings.history.restoreFailed'), t)}
        </Alert>
      )}
      {rows.length === 0 && (
        <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center', py: 5 }}>
          {t(kind === 'deleted' ? 'settings.history.noneDeleted' : 'settings.history.none')}
        </Typography>
      )}
      {[...days].map(([day, items]) => (
        <SettingGroup key={day} title={day}>
          {items.map((row) => (
            <HistoryRow
              key={row.key}
              row={row}
              inLibrary={inLibrary.has(titleKey(row.item))}
              restoring={restoring.isLoading && restoring.originalArgs === row.deletedId}
              disabled={restoring.isLoading}
              onRestore={(id) => void restore(id)}
            />
          ))}
        </SettingGroup>
      ))}
      {rows.length > shown && (
        <Button fullWidth onClick={() => setShown(shown + PAGE_SIZE)} sx={{ mt: 2 }}>
          {t('settings.history.more')}
        </Button>
      )}
    </>
  );
}

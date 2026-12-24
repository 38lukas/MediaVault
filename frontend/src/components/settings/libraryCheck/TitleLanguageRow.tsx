'use client';

import { useRef, useState } from 'react';
import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import { useT } from '@/i18n';
import { CheckCircleOutlineOutlinedIcon, CloudDownloadOutlinedIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import {
  useApplyTitlesMutation,
  useGetMediaEntriesQuery,
  usePreviewTitlesMutation,
  type TitlePreviewItem,
} from '@/redux/api';
import { formatMediaTitle, type MediaItem, type TitleLanguage } from '@/types/media';
import { SettingRow } from '../parts';
import { EntryRow, FetchProgress, GroupHeader, TaskDialog } from './parts';

const BATCH = 10; // Backend maximum per preview.

type Phase = 'fetching' | 'review' | 'done';
type Change = { entry: MediaItem; title: string; season_name: string | null; status: TitlePreviewItem['status'] };

// Button that looks up the titles of the library in the chosen language, with a list to check before saving.
export function TitleLanguageRow({ language }: { language: TitleLanguage }) {
  const t = useT();
  const { data: entries = [] } = useGetMediaEntriesQuery();
  const [previewTitles] = usePreviewTitlesMutation();
  const [applyTitles, applying] = useApplyTitlesMutation();
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>('fetching');
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [changes, setChanges] = useState<Change[]>([]);
  const [counts, setCounts] = useState({ same: 0, failed: 0 });
  const [accepted, setAccepted] = useState<ReadonlySet<number>>(new Set());
  const run = useRef(0); // Closing or stopping ends the current run.

  const candidates = entries.filter((entry) => entry.external_id.startsWith('tmdb_'));
  const chosen = changes.filter(({ entry }) => accepted.has(entry.id));

  const start = async () => {
    const id = ++run.current;
    // Seasons of one show next to each other share a lookup.
    const sorted = [...candidates].sort((a, b) => a.external_id.localeCompare(b.external_id));
    applying.reset();
    setPhase('fetching');
    setProgress({ done: 0, total: sorted.length });
    setOpen(true);
    const found: Change[] = [];
    const count = { same: 0, failed: 0 };
    for (let from = 0; from < sorted.length && run.current === id; from += BATCH) {
      const batch = sorted.slice(from, from + BATCH);
      const answers = await previewTitles(batch.map((entry) => entry.id))
        .unwrap()
        .catch((): TitlePreviewItem[] => []);
      const byId = new Map(answers.map((answer) => [answer.entry_id, answer]));
      for (const entry of batch) {
        const answer = byId.get(entry.id);
        if (answer?.status === 'same') count.same += 1;
        else if (!answer?.title) count.failed += 1;
        else found.push({ entry, title: answer.title, season_name: answer.season_name, status: answer.status });
      }
      if (run.current === id) setProgress({ done: from + batch.length, total: sorted.length });
    }
    if (run.current !== id) return;
    found.sort((a, b) => a.entry.title.localeCompare(b.entry.title));
    setChanges(found);
    setCounts(count);
    setAccepted(new Set(found.filter(({ status }) => status === 'ok').map(({ entry }) => entry.id)));
    setPhase('review');
  };

  const close = () => {
    if (applying.isLoading) return;
    run.current += 1;
    setOpen(false);
  };

  const apply = async () => {
    try {
      await applyTitles(
        chosen.map(({ entry, title, season_name }) => ({ entry_id: entry.id, title, season_name })),
      ).unwrap();
      setPhase('done');
    } catch {
      // The error stays visible in the list, so the user can try again.
    }
  };

  const toggle = (ids: number[], on: boolean) => {
    const next = new Set(accepted);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    setAccepted(next);
  };

  const group = (status: 'ok' | 'edited') => {
    const items = changes.filter((change) => change.status === status);
    if (items.length === 0) return null;
    const ids = items.map(({ entry }) => entry.id);
    const on = ids.filter((id) => accepted.has(id)).length;
    return (
      <Box>
        <GroupHeader
          label={t(`settings.titles.${status}`)}
          count={items.length}
          color={status === 'ok' ? 'success.main' : 'warning.main'}
          checked={on === ids.length}
          indeterminate={on > 0 && on < ids.length}
          onToggle={() => toggle(ids, on < ids.length)}
        />
        {status === 'edited' && (
          <Typography variant="caption" component="p" sx={{ color: 'text.secondary', px: 1, mb: 0.5 }}>
            {t('settings.titles.editedHint')}
          </Typography>
        )}
        {items.map(({ entry, title, season_name }) => (
          <EntryRow
            key={entry.id}
            item={{
              title,
              season_name,
              media_type: entry.media_type,
              poster_path: entry.poster_path ?? null,
            }}
            checked={accepted.has(entry.id)}
            disabled={applying.isLoading}
            onToggle={() => toggle([entry.id], !accepted.has(entry.id))}
            detail={t('settings.titles.before', { title: formatMediaTitle(entry.title, entry.season_name) })}
          />
        ))}
      </Box>
    );
  };

  const cancel = (
    <Button color="inherit" onClick={close} disabled={applying.isLoading} sx={{ color: 'text.secondary' }}>
      {t('common.cancel')}
    </Button>
  );

  return (
    <>
      <SettingRow
        title={t('settings.titles.row')}
        hint={t('settings.titles.rowHint')}
        control={
          <Button
            variant="outlined"
            startIcon={<CloudDownloadOutlinedIcon />}
            disabled={candidates.length === 0}
            onClick={() => void start()}
          >
            {t('settings.titles.start')}
          </Button>
        }
      />
      {open && (
        <TaskDialog
          open
          onClose={close}
          closeDisabled={applying.isLoading}
          icon={CloudDownloadOutlinedIcon}
          title={t(`settings.titles.title.${language}`)}
          actions={
            phase === 'done' ? (
              <Button variant="contained" onClick={close}>
                {t('settings.check.close')}
              </Button>
            ) : phase === 'review' && changes.length > 0 ? (
              <>
                {cancel}
                <Button
                  variant="contained"
                  disabled={chosen.length === 0 || applying.isLoading}
                  onClick={() => void apply()}
                >
                  {applying.isLoading ? t('common.applying') : t('settings.titles.apply', { count: chosen.length })}
                </Button>
              </>
            ) : (
              cancel
            )
          }
        >
          {phase === 'fetching' && <FetchProgress {...progress} />}
          {phase === 'review' && (
            <Stack spacing={1}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {t(changes.length > 0 ? 'settings.titles.summary' : 'settings.titles.none')}
              </Typography>
              {counts.same > 0 && (
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {t('settings.titles.same', { count: counts.same })}
                </Typography>
              )}
              {counts.failed > 0 && (
                <Alert severity="warning">{t('settings.titles.failed', { count: counts.failed })}</Alert>
              )}
              {applying.isError && <Alert severity="error">{t('settings.titles.applyFailed')}</Alert>}
              {group('edited')}
              {group('ok')}
            </Stack>
          )}
          {phase === 'done' && (
            <Stack spacing={1.5} sx={{ py: 7, alignItems: 'center', textAlign: 'center' }}>
              <CheckCircleOutlineOutlinedIcon sx={{ fontSize: 52, color: 'success.main' }} />
              <Typography variant="h6" sx={{ color: palette.textOnDark }}>
                {t('settings.titles.done', { count: applying.data?.updated ?? 0 })}
              </Typography>
            </Stack>
          )}
        </TaskDialog>
      )}
    </>
  );
}

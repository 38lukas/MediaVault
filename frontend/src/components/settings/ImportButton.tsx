'use client';

import { useRef, useState, type ReactNode } from 'react';
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, Typography } from '@mui/material';
import { DialogHeader } from '@/components/common/DialogHeader';
import { Unfold } from '@/components/common/Unfold';
import { Loader } from '@/components/layout/Loader';
import { isTranslationKey, useLocale, useT, type TFunction } from '@/i18n';
import { useCloseOnBack } from '@/lib/useCloseOnBack';
import { useRestoreBackupMutation } from '@/redux/api';
import type { RestoreResult } from '@/types/backup';
import { getApiErrorMessage } from '@/utils/apiError';
import type { DataScope } from '@/utils/dataExport';
import { SettingGroup, SwitchRow } from './parts';

const MAX_MB = 15; // MAX_BYTES in backend app/services/backup_restore.py.
const SCROLL_SX = { maxHeight: 180, overflowY: 'auto', overflowWrap: 'anywhere' } as const;

// Entry fields as the user knows them; everything else is called "details".
const FIELD_GROUPS: Record<string, string> = {
  played_dates: 'journal',
  rewatch_dates: 'journal',
  played_minutes: 'journal',
  watched_episodes: 'journal',
  episodes_adjustment: 'journal',
  number_of_rewatches: 'journal',
  started_at: 'dates',
  finished_at: 'dates',
};

function fieldNames(t: TFunction, fields: string[]): string {
  const names = fields.map((field) => {
    const key = `settings.restore.field.${FIELD_GROUPS[field] ?? field}`;
    return t(isTranslationKey(key) ? key : 'settings.restore.field.details');
  });
  return [...new Set(names)].join(', ');
}

type CountKey = 'missing' | 'added' | 'extended' | 'overwritten' | 'unchanged' | 'different' | 'skipped';

// What the import does, or did, in a few lines.
function Numbers({ result, scope }: { result: RestoreResult; scope: DataScope }) {
  const t = useT();
  const { entries, lists, favorites } = result;
  const line = (counts: Partial<Record<CountKey, number>>) =>
    (Object.keys(counts) as CountKey[])
      .filter((key) => counts[key])
      .map((key) => t(`settings.restore.${key}`, { count: counts[key]! }))
      .join(' · ') || t('settings.restore.nothing');
  const rows = {
    entries: line({
      added: entries.added,
      overwritten: entries.overwritten,
      different: entries.different - entries.overwritten,
      // A list also names titles that are not in the library; some of them may be in this one.
      unchanged: entries.unchanged + (scope === 'lists' ? lists.found : 0),
      missing: scope === 'lists' ? lists.missing : 0,
    }),
    lists: line({ added: lists.added, extended: lists.extended, unchanged: lists.unchanged }),
    favorites: line({
      added: favorites.added,
      overwritten: favorites.overwritten,
      skipped: favorites.skipped,
      unchanged: favorites.unchanged,
    }),
  };
  return (
    <Box component="dl" sx={{ display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 3, rowGap: 1, my: 2 }}>
      {(scope === 'lists' ? (['lists', 'entries'] as const) : (['entries', 'lists', 'favorites'] as const)).map((id) => (
        <Box key={id} sx={{ display: 'contents' }}>
          <Typography component="dt" sx={{ fontWeight: 600 }}>
            {t(`settings.restore.${id}`)}
          </Typography>
          <Typography component="dd" color="textSecondary" sx={{ m: 0 }}>
            {rows[id]}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

// Parts of the file that stay out, so nobody finds out later.
function Problems({ result }: { result: RestoreResult }) {
  const t = useT();
  if (result.problem_count === 0) return null;
  const unnamed = result.problem_count - result.problems.length;
  return (
    <Alert severity="warning" sx={{ mb: 1 }}>
      {t('settings.restore.problems', { count: result.problem_count })}
      <Box component="ul" tabIndex={0} aria-label={t('settings.restore.problemList')} sx={{ ...SCROLL_SX, pl: 2, my: 0.5 }}>
        {result.problems.map((problem, index) => (
          <li key={index}>
            {t(`settings.restore.problem.${problem.kind}`)}: {problem.name === '?' ? t('settings.restore.unnamed') : problem.name}
            {problem.reason === 'The file contains this title twice' && ` (${t('settings.restore.twice')})`}
          </li>
        ))}
        {unnamed > 0 && <li>{t('settings.restore.more', { count: unnamed })}</li>}
      </Box>
    </Alert>
  );
}

// Which titles are not the same here and in the file, on request.
function DifferentTitles({ result }: { result: RestoreResult }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const unnamed = result.entries.different - result.different.length;
  return (
    <Box sx={{ pb: 1.5 }}>
      <Button size="small" aria-expanded={open} onClick={() => setOpen(!open)} sx={{ ml: -1.5 }}>
        {t(open ? 'settings.restore.hideDifferent' : 'settings.restore.showDifferent')}
      </Button>
      <Unfold open={open}>
        <Box
          component="ul"
          tabIndex={0}
          aria-label={t('settings.restore.showDifferent')}
          sx={{ ...SCROLL_SX, pl: 2, my: 0.5, fontSize: '0.875rem' }}
        >
          {result.different.map((row, index) => (
            <li key={index}>
              {row.title}
              {row.season_number != null && ` (${t('settings.restore.season', { number: row.season_number })})`}
              {': '}
              <Box component="span" sx={{ color: 'text.secondary' }}>
                {fieldNames(t, row.fields)}
              </Box>
            </li>
          ))}
          {unnamed > 0 && <li>{t('settings.restore.more', { count: unnamed })}</li>}
        </Box>
      </Unfold>
    </Box>
  );
}

// Imports an exported file: choose the file, see what would happen, confirm. The server never deletes anything.
export function ImportButton({ scope }: { scope: DataScope }) {
  const t = useT();
  const locale = useLocale();
  const input = useRef<HTMLInputElement>(null);
  // Answers for a file that was put aside in the meantime are ignored.
  const latest = useRef(0);
  const [restore] = useRestoreBackupMutation();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState<'checking' | 'applying' | null>(null);
  // The first look at the file decides which options are offered; the preview follows the options.
  const [first, setFirst] = useState<RestoreResult | null>(null);
  const [preview, setPreview] = useState<RestoreResult | null>(null);
  const [done, setDone] = useState<RestoreResult | null>(null);
  const [overwrite, setOverwrite] = useState(false);
  const [withSettings, setWithSettings] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    latest.current += 1;
    setFile(null);
    setBusy(null);
    setFirst(null);
    setPreview(null);
    setDone(null);
    setOverwrite(false);
    setWithSettings(false);
    setError(null);
  };

  const close = () => {
    if (busy !== 'applying') setOpen(false);
  };
  useCloseOnBack(open, close);

  // Undefined if it failed or is not wanted any more.
  const send = async (source: File, dryRun: boolean, replace: boolean) => {
    const run = ++latest.current;
    setBusy(dryRun ? 'checking' : 'applying');
    setError(null);
    const answer = await restore({
      file: source,
      dryRun,
      overwrite: replace,
      restoreSettings: withSettings,
      listsOnly: scope === 'lists',
    });
    if (run !== latest.current) return undefined;
    setBusy(null);
    if (answer.error) setError(getApiErrorMessage(answer.error, t('settings.restore.failed'), t));
    return answer.data;
  };

  const choose = async (chosen: File) => {
    reset();
    if (chosen.size > MAX_MB * 1024 * 1024) {
      setError(t('error.backupSize', { mb: MAX_MB }));
      return;
    }
    const result = await send(chosen, true, false);
    if (!result) return;
    setFile(chosen);
    setFirst(result);
    setPreview(result);
  };

  const changeOverwrite = async (value: boolean) => {
    if (!file) return;
    setOverwrite(value);
    const run = latest.current + 1;
    const result = await send(file, true, value);
    if (result) setPreview(result);
    // Failed: the switch goes back, unless the dialog was closed or has another file by now.
    else if (run === latest.current) setOverwrite(!value);
  };

  const apply = async () => {
    if (!file) return;
    const result = await send(file, false, overwrite);
    if (result) setDone(result);
  };

  const changes =
    preview != null &&
    preview.entries.added +
      preview.entries.overwritten +
      preview.lists.added +
      preview.lists.extended +
      preview.favorites.added +
      preview.favorites.overwritten >
      0;
  const date =
    first?.exported_at && new Date(first.exported_at).toLocaleDateString(locale, { dateStyle: 'long' });

  let content: ReactNode;
  if (done) {
    content = (
      <>
        <Alert severity="success">{t(`settings.data.${scope}.done`)}</Alert>
        <Numbers result={done} scope={scope} />
        <Problems result={done} />
      </>
    );
  } else if (first && preview) {
    const somethingDiffers = first.entries.different > 0 || first.favorites.skipped > 0;
    content = (
      <>
        <Typography>{date ? t('settings.restore.from', { date }) : t('settings.restore.fromUnknown')}</Typography>
        <Box aria-live="polite" sx={{ opacity: busy === 'checking' ? 0.5 : 1, transition: 'opacity 150ms' }}>
          <Numbers result={preview} scope={scope} />
        </Box>
        <Problems result={first} />
        {(somethingDiffers || first.settings.length > 0) && (
          <Box sx={{ mt: 2 }}>
            <SettingGroup>
              {somethingDiffers && (
                <Box>
                  <SwitchRow
                    title={t('settings.restore.overwrite')}
                    note={t('settings.restore.overwriteNote')}
                    checked={overwrite}
                    disabled={busy != null}
                    onChange={(value) => void changeOverwrite(value)}
                  />
                  {first.entries.different > 0 && <DifferentTitles result={first} />}
                </Box>
              )}
              {first.settings.length > 0 && (
                <SwitchRow
                  title={t('settings.restore.settings')}
                  note={t('settings.restore.settingsNote')}
                  checked={withSettings}
                  disabled={busy === 'applying'}
                  onChange={setWithSettings}
                />
              )}
            </SettingGroup>
          </Box>
        )}
        <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
          {t(changes || withSettings ? 'settings.restore.safe' : 'settings.restore.upToDate')}
        </Typography>
      </>
    );
  } else if (busy) {
    content = <Loader label={t('settings.restore.checking')} size="section" />;
  } else {
    content = (
      <>
        <Typography>{t('settings.restore.intro')}</Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mt: 1.5 }}>
          {t(`settings.data.${scope}.importNote`)}
        </Typography>
      </>
    );
  }

  return (
    <>
      <Button variant="outlined" onClick={() => setOpen(true)} aria-label={t(`settings.data.${scope}.import`)}>
        {t('settings.data.import')}
      </Button>
      <Dialog
        open={open}
        onClose={close}
        maxWidth="sm"
        fullWidth
        slotProps={{ transition: { onExited: reset } }}
      >
        <DialogHeader title={t(`settings.data.${scope}.import`)} onClose={close} closeDisabled={busy === 'applying'} />
        <DialogContent>
          {content}
          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}
          <input
            ref={input}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(event) => {
              const chosen = event.target.files?.[0];
              event.target.value = '';
              if (chosen) void choose(chosen);
            }}
          />
        </DialogContent>
        <DialogActions>
          {done ? (
            <Button variant="contained" onClick={close}>
              {t('common.close')}
            </Button>
          ) : (
            <>
              <Button
                variant={preview ? 'text' : 'contained'}
                disabled={busy != null}
                onClick={() => input.current?.click()}
              >
                {t(preview ? 'settings.restore.otherFile' : 'settings.restore.choose')}
              </Button>
              {preview && (
                <Button
                  variant="contained"
                  disabled={busy != null || !(changes || withSettings)}
                  startIcon={busy === 'applying' ? <CircularProgress size={16} color="inherit" /> : undefined}
                  onClick={() => void apply()}
                >
                  {t('settings.data.import')}
                </Button>
              )}
            </>
          )}
        </DialogActions>
      </Dialog>
    </>
  );
}

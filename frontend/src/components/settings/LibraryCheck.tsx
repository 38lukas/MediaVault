'use client';

import { useMemo, useRef, useState, type ElementType, type ReactElement, type ReactNode } from 'react';
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  Stack,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  CheckCircleOutlineOutlinedIcon,
  CloseIcon,
  CloudDownloadOutlinedIcon,
  ErrorOutlineIcon,
  ImageOutlinedIcon,
  InfoOutlinedIcon,
  LinkIcon,
  ManageSearchIcon,
  WarningAmberIcon,
} from '@/lib/icons';
import { palette } from '@/lib/palette';
import { isTranslationKey, useT, type TFunction } from '@/i18n';
import { mediaTypeLabel } from '@/i18n/labels';
import {
  useApplyLibraryRepairMutation,
  usePreviewLibraryRepairMutation,
  useScanLibraryQuery,
  type LibraryScanItem,
  type RepairApplyResponse,
  type RepairPreviewItem,
  type RepairSeverity,
} from '@/redux/api';
import { formatMediaTitle } from '@/types/media';

// Entries per preview request (backend max is 10); small batches keep the progress bar moving.
const PREVIEW_BATCH = 5;
const SEVERITIES: RepairSeverity[] = ['missing', 'incomplete', 'minor'];
const SEVERITY_STYLE: Record<RepairSeverity, { color: string; icon: ElementType }> = {
  missing: { color: 'error.main', icon: ErrorOutlineIcon },
  incomplete: { color: 'warning.main', icon: WarningAmberIcon },
  minor: { color: 'info.main', icon: InfoOutlinedIcon },
};

type Phase = 'scan' | 'fetching' | 'review' | 'done';

function fieldLabels(t: TFunction, fields: string[]): string {
  return fields
    .map((field) => {
      const key = `settings.check.field.${field}`;
      return isTranslationKey(key) ? t(key) : field;
    })
    .join(', ');
}

// Entries the scan pre-selects: everything except the "almost complete" group.
function defaultSelection(items: LibraryScanItem[]): Set<number> {
  return new Set(items.filter((item) => item.severity !== 'minor').map((item) => item.id));
}

function Poster({ src }: { src?: string | null }) {
  return (
    <Box
      sx={{
        width: 34,
        height: 50,
        flexShrink: 0,
        borderRadius: 1,
        overflow: 'hidden',
        backgroundColor: palette.fieldBg,
        border: `1px solid ${palette.borderSubtle}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <ImageOutlinedIcon sx={{ fontSize: 18, color: palette.textDisabled }} />
      )}
    </Box>
  );
}

interface EntryRowProps {
  item: LibraryScanItem;
  checked: boolean;
  disabled?: boolean;
  onToggle?: () => void;
  poster?: string | null;
  detail: ReactNode;
  chips?: ReactNode;
}

// One entry line: checkbox, poster, title, type and a detail line.
function EntryRow({ item, checked, disabled, onToggle, poster, detail, chips }: EntryRowProps) {
  const t = useT();
  return (
    <Box
      component="label"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        px: 1,
        py: 0.75,
        borderRadius: 1.5,
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.55 : 1,
        '&:hover': disabled ? undefined : { backgroundColor: palette.fieldBg },
      }}
    >
      <Checkbox size="small" checked={checked} disabled={disabled} onChange={onToggle} sx={{ p: 0.5 }} />
      <Poster src={poster ?? item.poster_path} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
            {formatMediaTitle(item.title, item.season_name)}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', flexShrink: 0 }}>
            {mediaTypeLabel(t, item.media_type)}
          </Typography>
        </Box>
        <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }} noWrap>
          {detail}
        </Typography>
      </Box>
      {chips && <Box sx={{ display: 'flex', gap: 0.75, flexShrink: 0 }}>{chips}</Box>}
    </Box>
  );
}

function GroupHeader({
  label,
  count,
  color,
  checked,
  indeterminate,
  onToggle,
}: {
  label: string;
  count: number;
  color: string;
  checked?: boolean;
  indeterminate?: boolean;
  onToggle?: () => void;
}) {
  const t = useT();
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1, pt: 1.5, pb: 0.5 }}>
      {onToggle && (
        <Checkbox
          size="small"
          checked={!!checked}
          indeterminate={indeterminate}
          onChange={onToggle}
          sx={{ p: 0.5 }}
          slotProps={{ input: { 'aria-label': t('settings.check.selectGroup', { group: label }) } }}
        />
      )}
      <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: color }} />
      <Typography variant="overline" sx={{ lineHeight: 1.5, letterSpacing: 0.8 }}>
        {label}
      </Typography>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {count}
      </Typography>
    </Box>
  );
}

function SmallChip({ label, color, icon, tooltip }: { label: string; color: string; icon?: ReactElement; tooltip?: string }) {
  const chip = (
    <Chip
      size="small"
      variant="outlined"
      icon={icon}
      label={label}
      sx={{ height: 22, fontSize: 11, color, borderColor: color, '& .MuiChip-icon': { color, fontSize: 14 } }}
    />
  );
  return tooltip ? <Tooltip title={tooltip}>{chip}</Tooltip> : chip;
}

// Full-screen-on-mobile dialog: scan → pick entries → fetch → review → apply.
function LibraryCheckDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const scan = useScanLibraryQuery(undefined, { skip: !open, refetchOnMountOrArgChange: true });
  const [previewRepair] = usePreviewLibraryRepairMutation();
  const [applyRepair, applyState] = useApplyLibraryRepairMutation();

  const [phase, setPhase] = useState<Phase>('scan');
  const [selection, setSelection] = useState<Set<number> | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [previews, setPreviews] = useState<RepairPreviewItem[]>([]);
  const [fetchedItems, setFetchedItems] = useState<Map<number, LibraryScanItem>>(new Map());
  const [accepted, setAccepted] = useState<Set<number> | null>(null);
  const [result, setResult] = useState<RepairApplyResponse | null>(null);
  const stopRef = useRef(false);

  const items = useMemo(() => scan.data ?? [], [scan.data]);
  const selected = selection ?? defaultSelection(items);
  const groups = SEVERITIES.map((severity) => ({
    severity,
    items: items.filter((item) => item.severity === severity),
  }));

  const ready = previews.filter((preview) => preview.status === 'ok');
  const unchanged = previews.filter((preview) => preview.status !== 'ok');
  const acceptedIds = accepted ?? new Set(ready.map((preview) => preview.entry_id));
  const acceptedCount = ready.filter((preview) => acceptedIds.has(preview.entry_id)).length;

  const toggle = (set: Set<number>, ids: number[], on: boolean) => {
    const next = new Set(set);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    return next;
  };

  const resetToScan = () => {
    setPhase('scan');
    setSelection(null);
    setPreviews([]);
    setAccepted(null);
    setResult(null);
    applyState.reset();
  };

  const handleClose = () => {
    if (phase === 'fetching' || applyState.isLoading) return;
    onClose();
    resetToScan();
  };

  const handleFetch = async () => {
    const chosen = items.filter((item) => selected.has(item.id));
    const ids = chosen.map((item) => item.id);
    stopRef.current = false;
    setFetchedItems(new Map(chosen.map((item) => [item.id, item])));
    setProgress({ done: 0, total: ids.length });
    setPhase('fetching');
    const results: RepairPreviewItem[] = [];
    for (let start = 0; start < ids.length && !stopRef.current; start += PREVIEW_BATCH) {
      const batch = ids.slice(start, start + PREVIEW_BATCH);
      try {
        results.push(...(await previewRepair(batch).unwrap()));
      } catch {
        results.push(
          ...batch.map((entryId) => ({
            entry_id: entryId,
            status: 'error' as const,
            matched_by: null,
            match: null,
            external_id: null,
            fills: {},
            error: null,
          })),
        );
      }
      setProgress({ done: Math.min(start + PREVIEW_BATCH, ids.length), total: ids.length });
    }
    setPreviews(results);
    setAccepted(null);
    setPhase('review');
  };

  const handleApply = async () => {
    const payload = ready
      .filter((preview) => acceptedIds.has(preview.entry_id))
      .map((preview) => ({ entry_id: preview.entry_id, external_id: preview.external_id, fields: preview.fills }));
    try {
      setResult(await applyRepair(payload).unwrap());
      setPhase('done');
    } catch {
      // The error alert stays visible; the review is kept so the user can retry.
    }
  };

  const renderScan = () => {
    if (scan.isFetching && !scan.data) {
      return (
        <Stack spacing={2} sx={{ py: 8, alignItems: 'center' }}>
          <CircularProgress size={32} />
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {t('settings.check.scanning')}
          </Typography>
        </Stack>
      );
    }
    if (scan.isError) {
      return (
        <Alert severity="error" action={<Button onClick={() => void scan.refetch()}>{t('settings.check.retry')}</Button>}>
          {t('settings.check.scanFailed')}
        </Alert>
      );
    }
    if (items.length === 0) {
      return (
        <Stack spacing={1} sx={{ py: 8, alignItems: 'center', textAlign: 'center' }}>
          <CheckCircleOutlineOutlinedIcon sx={{ fontSize: 48, color: 'success.main' }} />
          <Typography variant="h6">{t('settings.check.allGood')}</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {t('settings.check.allGoodHint')}
          </Typography>
        </Stack>
      );
    }
    return (
      <Stack spacing={1}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 1.5, mb: 1 }}>
          {groups.map(({ severity, items: groupItems }) => {
            const { color, icon: Icon } = SEVERITY_STYLE[severity];
            const ids = groupItems.map((item) => item.id);
            const allOn = ids.length > 0 && ids.every((id) => selected.has(id));
            return (
              <ButtonBase
                key={severity}
                disabled={ids.length === 0}
                onClick={() => setSelection(toggle(selected, ids, !allOn))}
                sx={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'flex-start',
                  gap: 1.5,
                  p: 1.5,
                  borderRadius: 2,
                  textAlign: 'left',
                  border: '1px solid',
                  borderColor: allOn ? color : palette.border,
                  backgroundColor: allOn ? palette.fieldBg : 'transparent',
                  opacity: ids.length === 0 ? 0.45 : 1,
                  transition: 'border-color 120ms, background-color 120ms',
                }}
              >
                <Icon sx={{ color, mt: 0.25 }} />
                <Box sx={{ flex: 1 }}>
                  <Typography variant="h5" sx={{ fontWeight: 700, lineHeight: 1.1 }}>
                    {ids.length}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {t(`settings.check.severity.${severity}`)}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {t(`settings.check.severityHint.${severity}`)}
                  </Typography>
                </Box>
                <Checkbox size="small" checked={allOn} tabIndex={-1} sx={{ p: 0, pointerEvents: 'none' }} />
              </ButtonBase>
            );
          })}
        </Box>

        {groups
          .filter((group) => group.items.length > 0)
          .map(({ severity, items: groupItems }) => {
            const ids = groupItems.map((item) => item.id);
            const onCount = ids.filter((id) => selected.has(id)).length;
            return (
              <Box key={severity}>
                <GroupHeader
                  label={t(`settings.check.severity.${severity}`)}
                  count={groupItems.length}
                  color={SEVERITY_STYLE[severity].color}
                  checked={onCount === ids.length}
                  indeterminate={onCount > 0 && onCount < ids.length}
                  onToggle={() => setSelection(toggle(selected, ids, onCount < ids.length))}
                />
                {groupItems.map((item) => (
                  <EntryRow
                    key={item.id}
                    item={item}
                    checked={selected.has(item.id)}
                    onToggle={() => setSelection(toggle(selected, [item.id], !selected.has(item.id)))}
                    detail={
                      item.missing_fields.length > 0
                        ? t('settings.check.missing', { fields: fieldLabels(t, item.missing_fields) })
                        : t('settings.check.noIdHint')
                    }
                    chips={
                      !item.has_id && (
                        <SmallChip
                          label={t('settings.check.noId')}
                          color={palette.textDisabled}
                          icon={<LinkIcon />}
                          tooltip={t('settings.check.noIdHint')}
                        />
                      )
                    }
                  />
                ))}
              </Box>
            );
          })}
      </Stack>
    );
  };

  const renderFetching = () => (
    <Stack spacing={2} sx={{ py: 6, px: { xs: 0, sm: 4 } }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <CloudDownloadOutlinedIcon sx={{ color: palette.primary }} />
        <Typography variant="body1" sx={{ fontWeight: 600 }}>
          {t('settings.check.fetching', { done: progress.done, total: progress.total })}
        </Typography>
      </Stack>
      <LinearProgress
        variant="determinate"
        value={progress.total ? (progress.done / progress.total) * 100 : 0}
        sx={{ height: 8, borderRadius: 4 }}
      />
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {t('settings.check.fetchingHint')}
      </Typography>
    </Stack>
  );

  const renderReview = () => (
    <Stack spacing={1}>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        {t('settings.check.reviewSummary', { ready: ready.length, unchanged: unchanged.length })}
      </Typography>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {t('settings.check.reviewHint')}
      </Typography>
      {applyState.isError && <Alert severity="error">{t('settings.check.applyFailed')}</Alert>}

      {ready.length > 0 && (
        <Box>
          <GroupHeader
            label={t('settings.check.ready')}
            count={ready.length}
            color="success.main"
            checked={acceptedCount === ready.length}
            indeterminate={acceptedCount > 0 && acceptedCount < ready.length}
            onToggle={() =>
              setAccepted(toggle(acceptedIds, ready.map((p) => p.entry_id), acceptedCount < ready.length))
            }
          />
          {ready.map((preview) => {
            const item = fetchedItems.get(preview.entry_id);
            if (!item) return null;
            const fields = Object.keys(preview.fills);
            if (preview.external_id) fields.push('external_id');
            const byName = preview.matched_by === 'name';
            const matchName = preview.match
              ? preview.match.year
                ? `${preview.match.name} (${preview.match.year})`
                : preview.match.name
              : '';
            return (
              <EntryRow
                key={preview.entry_id}
                item={item}
                checked={acceptedIds.has(preview.entry_id)}
                onToggle={() =>
                  setAccepted(toggle(acceptedIds, [preview.entry_id], !acceptedIds.has(preview.entry_id)))
                }
                poster={typeof preview.fills.poster_path === 'string' ? preview.fills.poster_path : undefined}
                detail={
                  <>
                    {byName && (
                      <Box component="span" sx={{ color: 'warning.main' }}>
                        {t('settings.check.matchedAs', { name: matchName })}
                        {' · '}
                      </Box>
                    )}
                    {t('settings.check.adds', { fields: fieldLabels(t, fields) })}
                  </>
                }
                chips={
                  byName && (
                    <SmallChip label={t('settings.check.matchedByName')} color="warning.main" icon={<WarningAmberIcon />} />
                  )
                }
              />
            );
          })}
        </Box>
      )}

      {unchanged.length > 0 && (
        <Box>
          <GroupHeader label={t('settings.check.unchanged')} count={unchanged.length} color={palette.textDisabled} />
          {unchanged.map((preview) => {
            const item = fetchedItems.get(preview.entry_id);
            if (!item) return null;
            return (
              <EntryRow
                key={preview.entry_id}
                item={item}
                checked={false}
                disabled
                detail={
                  <Tooltip title={preview.error ?? ''} placement="bottom-start">
                    <span>{t(`settings.check.status.${preview.status as 'nothing_new' | 'no_match' | 'error'}`)}</span>
                  </Tooltip>
                }
              />
            );
          })}
        </Box>
      )}
    </Stack>
  );

  const renderDone = () => {
    const duplicates = result?.skipped.filter((skip) => skip.reason === 'duplicate_id').length ?? 0;
    return (
      <Stack spacing={1.5} sx={{ py: 7, alignItems: 'center', textAlign: 'center' }}>
        <CheckCircleOutlineOutlinedIcon sx={{ fontSize: 52, color: 'success.main' }} />
        <Typography variant="h6">{t('settings.check.done', { count: result?.updated ?? 0 })}</Typography>
        {duplicates > 0 && (
          <Typography variant="body2" sx={{ color: 'text.secondary', maxWidth: 420 }}>
            {t('settings.check.duplicates', { count: duplicates })}
          </Typography>
        )}
      </Stack>
    );
  };

  const actions = () => {
    if (phase === 'scan') {
      const count = items.filter((item) => selected.has(item.id)).length;
      return (
        <>
          <Typography variant="body2" sx={{ color: 'text.secondary', mr: 'auto' }}>
            {items.length > 0 && t('settings.check.selected', { count })}
          </Typography>
          <Button color="inherit" onClick={handleClose} sx={{ color: 'text.secondary' }}>
            {t('settings.check.close')}
          </Button>
          {items.length > 0 && (
            <Button
              variant="contained"
              startIcon={<CloudDownloadOutlinedIcon />}
              disabled={count === 0 || scan.isFetching}
              onClick={() => void handleFetch()}
            >
              {t('settings.check.fetch', { count })}
            </Button>
          )}
        </>
      );
    }
    if (phase === 'fetching') {
      return (
        <Button color="inherit" onClick={() => (stopRef.current = true)} sx={{ color: 'text.secondary' }}>
          {t('settings.check.stop')}
        </Button>
      );
    }
    if (phase === 'review') {
      return (
        <>
          <Button color="inherit" onClick={resetToScan} disabled={applyState.isLoading} sx={{ color: 'text.secondary', mr: 'auto' }}>
            {t('settings.check.back')}
          </Button>
          <Button
            variant="contained"
            disabled={acceptedCount === 0 || applyState.isLoading}
            onClick={() => void handleApply()}
          >
            {applyState.isLoading ? t('common.applying') : t('settings.check.apply', { count: acceptedCount })}
          </Button>
        </>
      );
    }
    return (
      <>
        <Button color="inherit" onClick={resetToScan} sx={{ color: 'text.secondary', mr: 'auto' }}>
          {t('settings.check.scanAgain')}
        </Button>
        <Button variant="contained" onClick={handleClose}>
          {t('settings.check.close')}
        </Button>
      </>
    );
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="md"
      fullScreen={fullScreen}
      slotProps={{
        paper: {
          sx: {
            backgroundImage: 'none',
            backgroundColor: palette.surface,
            border: fullScreen ? 'none' : `1px solid ${palette.border}`,
            borderRadius: fullScreen ? 0 : 3,
          },
        },
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pr: 1.5 }}>
        <ManageSearchIcon sx={{ color: palette.primary }} />
        <Box component="span" sx={{ flex: 1 }}>
          {t('settings.check.title')}
        </Box>
        <IconButton
          aria-label={t('settings.check.close')}
          onClick={handleClose}
          disabled={phase === 'fetching' || applyState.isLoading}
          size="small"
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ borderColor: palette.border, minHeight: 320 }}>
        {phase === 'scan' && renderScan()}
        {phase === 'fetching' && renderFetching()}
        {phase === 'review' && renderReview()}
        {phase === 'done' && renderDone()}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5, gap: 1 }}>{actions()}</DialogActions>
    </Dialog>
  );
}

// Library settings card that opens the library check.
export function LibraryCheckCard() {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: 2,
          p: 2.5,
          borderRadius: 2,
          border: `1px solid ${palette.border}`,
          backgroundColor: palette.surfaceElevated,
        }}
      >
        <Box
          sx={{
            width: 44,
            height: 44,
            flexShrink: 0,
            borderRadius: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: palette.fieldBg,
            border: `1px solid ${palette.borderSubtle}`,
          }}
        >
          <ManageSearchIcon sx={{ color: palette.primary }} />
        </Box>
        <Box sx={{ flex: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            {t('settings.check.title')}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {t('settings.check.description')}
          </Typography>
        </Box>
        <Button variant="outlined" startIcon={<ManageSearchIcon />} onClick={() => setOpen(true)} sx={{ flexShrink: 0 }}>
          {t('settings.check.scan')}
        </Button>
      </Box>
      <LibraryCheckDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}

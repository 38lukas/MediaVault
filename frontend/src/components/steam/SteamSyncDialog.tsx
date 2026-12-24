'use client';

import { useMemo, useRef, useState, type ElementType, type ReactNode, type RefObject } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  IconButton,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import { useCloseOnBack } from '@/lib/useCloseOnBack';
import { useIsMobile } from '@/lib/useIsMobile';
import {
  AddIcon,
  BlockIcon,
  CalendarTodayOutlinedIcon,
  CheckIcon,
  CloseIcon,
  ImageOutlinedIcon,
  LinkIcon,
  ScheduleOutlinedIcon,
  SportsEsportsOutlinedIcon,
  WarningAmberIcon,
} from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useLocale, useT, type TranslationKey } from '@/i18n';
import { statusLabel } from '@/i18n/labels';
import {
  useApplySteamReviewMutation,
  type SyncChange,
  type SyncChangeKind,
  type SyncDecision,
} from '@/redux/api';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { closeSteamDialog } from '@/redux/slices/steamSyncSlice';
import { formatDuration } from '@/utils/duration';
import { changeTitle, steamCoverUrls } from './steamSyncUtils';

const GROUPS: { kind: SyncChangeKind; label: TranslationKey; icon: ElementType }[] = [
  { kind: 'new_game', label: 'steam.review.group.new', icon: AddIcon },
  { kind: 'playtime', label: 'steam.review.group.playtime', icon: ScheduleOutlinedIcon },
  { kind: 'unmatched', label: 'steam.review.group.unmatched', icon: WarningAmberIcon },
];

const DECISIONS: { value: SyncDecision; label: TranslationKey; icon: ElementType; color: string }[] = [
  { value: 'apply', label: 'steam.review.apply', icon: CheckIcon, color: 'success.main' },
  { value: 'skip', label: 'steam.review.skip', icon: CloseIcon, color: 'text.secondary' },
  { value: 'ignore', label: 'steam.review.ignore', icon: BlockIcon, color: 'error.main' },
];

function defaultDecision(change: SyncChange): SyncDecision {
  return change.kind === 'unmatched' ? 'skip' : 'apply';
}

// Cover: the entry's poster, else Steam artwork, else a placeholder icon.
function Cover({ change }: { change: SyncChange }) {
  const sources = useMemo(
    () => [...(change.poster_path ? [change.poster_path] : []), ...steamCoverUrls(change.source_game_id)],
    [change.poster_path, change.source_game_id],
  );
  const [index, setIndex] = useState(0);
  const src = sources[index];
  return (
    <Box
      sx={{
        width: 48,
        height: 68,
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
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={() => setIndex((i) => i + 1)}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        <ImageOutlinedIcon sx={{ fontSize: 20, color: palette.textDisabled }} />
      )}
    </Box>
  );
}

function DetailChip({ icon: Icon, label, tone }: { icon?: ElementType; label: ReactNode; tone?: 'success' | 'primary' }) {
  return (
    <Chip
      size="small"
      icon={Icon ? <Icon sx={{ fontSize: '15px !important' }} /> : undefined}
      label={label}
      variant="outlined"
      sx={{
        height: 24,
        borderColor: tone === 'success' ? 'success.dark' : palette.borderMuted,
        color: tone === 'success' ? 'success.light' : tone === 'primary' ? palette.primary : 'text.secondary',
        backgroundColor: tone === 'success' ? 'rgba(102, 187, 106, 0.08)' : 'transparent',
        '& .MuiChip-icon': { color: 'inherit' },
      }}
    />
  );
}

// The chips that say what a change does.
function ChangeDetails({ change }: { change: SyncChange }) {
  const t = useT();
  const locale = useLocale();
  const gained = change.playtime_after - change.playtime_before;
  const chips: ReactNode[] = [];

  if (change.kind === 'unmatched') {
    return (
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {t('steam.review.unmatchedHint', { time: formatDuration(t, change.minutes) })}
      </Typography>
    );
  }
  if (change.kind === 'new_game') {
    chips.push(
      <DetailChip key="time" icon={ScheduleOutlinedIcon} tone="success" label={formatDuration(t, change.playtime_after)} />,
    );
  } else if (gained > 0) {
    chips.push(
      <DetailChip
        key="time"
        icon={ScheduleOutlinedIcon}
        label={`${formatDuration(t, change.playtime_before)} → ${formatDuration(t, change.playtime_after)}`}
      />,
      <DetailChip key="gain" tone="success" label={`+${formatDuration(t, gained)}`} />,
    );
  }
  if (change.status_after && change.status_after !== change.status_before) {
    chips.push(
      <DetailChip
        key="status"
        icon={SportsEsportsOutlinedIcon}
        tone="primary"
        label={
          change.status_before
            ? `${statusLabel(t, change.status_before)} → ${statusLabel(t, change.status_after)}`
            : statusLabel(t, change.status_after)
        }
      />,
    );
  }
  const journalDay = change.journal_day ?? change.session_day;
  if (journalDay) {
    const day = new Date(`${journalDay}T00:00:00`).toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
    });
    const label = change.session_minutes
      ? t('steam.review.journalDayTime', { day, time: formatDuration(t, change.session_minutes) })
      : t('steam.review.journalDay', { day });
    chips.push(<DetailChip key="day" icon={CalendarTodayOutlinedIcon} label={label} />);
  }
  if (change.first_match) {
    chips.push(<DetailChip key="match" icon={LinkIcon} label={t('steam.review.firstMatch')} />);
  }
  return <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>{chips}</Box>;
}

interface ChangeRowProps {
  change: SyncChange;
  decision?: SyncDecision; // Undefined in report mode.
  onDecide?: (decision: SyncDecision) => void;
}

function ChangeRow({ change, decision, onDecide }: ChangeRowProps) {
  const t = useT();
  const dimmed = decision === 'skip' || decision === 'ignore';
  const options = change.kind === 'unmatched' ? DECISIONS.filter((d) => d.value !== 'apply') : DECISIONS;
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: { xs: 'wrap', sm: 'nowrap' },
        alignItems: 'center',
        gap: 1.5,
        p: 1.25,
        borderRadius: 1.5,
        border: `1px solid ${palette.borderSubtle}`,
        backgroundColor: palette.surfaceElevated,
        transition: 'opacity 150ms ease, border-color 150ms ease',
        opacity: dimmed ? 0.55 : 1,
        '&:hover': { borderColor: palette.borderStrong },
      }}
    >
      <Cover change={change} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          variant="subtitle2"
          sx={{
            fontWeight: 600,
            mb: 0.75,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            textDecoration: decision === 'ignore' ? 'line-through' : 'none',
          }}
        >
          {changeTitle(change)}
        </Typography>
        <ChangeDetails change={change} />
      </Box>
      {decision && onDecide && (
        <ToggleButtonGroup
          exclusive
          size="small"
          value={decision}
          onChange={(_event, value: SyncDecision | null) => value && onDecide(value)}
          sx={{ flexShrink: 0, ml: { xs: 'auto', sm: 0 } }}
        >
          {options.map(({ value, label, icon: Icon, color }) => (
            <Tooltip key={value} title={t(label)}>
              <ToggleButton
                value={value}
                aria-label={t(label)}
                sx={{ px: 1.25, minWidth: { xs: 44, sm: 0 }, minHeight: { xs: 40, sm: 0 }, '&.Mui-selected': { color, backgroundColor: palette.selectedBg } }}
              >
                <Icon sx={{ fontSize: 18 }} />
              </ToggleButton>
            </Tooltip>
          ))}
        </ToggleButtonGroup>
      )}
    </Box>
  );
}

// Totals of the changes that will be (or were) saved.
function SummaryStats({ changes }: { changes: SyncChange[] }) {
  const t = useT();
  const totals = changes.reduce(
    (sum, change) => ({
      minutes: sum.minutes + Math.max(0, change.playtime_after - change.playtime_before),
      newGames: sum.newGames + (change.kind === 'new_game' ? 1 : 0),
      days: sum.days + (change.journal_day ? 1 : 0),
      statuses:
        sum.statuses +
        (change.kind === 'playtime' && change.status_after && change.status_after !== change.status_before ? 1 : 0),
    }),
    { minutes: 0, newGames: 0, days: 0, statuses: 0 },
  );
  const stats: { icon: ElementType; value: string; label: TranslationKey }[] = [
    { icon: ScheduleOutlinedIcon, value: `+${formatDuration(t, totals.minutes)}`, label: 'steam.review.stat.playtime' },
    { icon: AddIcon, value: String(totals.newGames), label: 'steam.review.stat.newGames' },
    { icon: CalendarTodayOutlinedIcon, value: String(totals.days), label: 'steam.review.stat.journalDays' },
    { icon: SportsEsportsOutlinedIcon, value: String(totals.statuses), label: 'steam.review.stat.statuses' },
  ];
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' }, gap: 1, mt: 2 }}>
      {stats.map(({ icon: Icon, value, label }) => (
        <Box
          key={label}
          sx={{
            px: 1.5,
            py: 1,
            borderRadius: 1.5,
            border: `1px solid ${palette.borderSubtle}`,
            backgroundColor: palette.fieldBg,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, color: 'text.secondary' }}>
            <Icon sx={{ fontSize: 15 }} />
            <Typography variant="caption">{t(label)}</Typography>
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
            {value}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

// Dialog content with its own decision state; remounted for every new set of changes.
function SteamSyncDialogBody({
  mode,
  changes,
  syncedAt,
  onClose,
  savingRef,
}: {
  mode: 'review' | 'report';
  changes: SyncChange[];
  syncedAt: string;
  onClose: () => void;
  savingRef: RefObject<boolean>;
}) {
  const t = useT();
  const locale = useLocale();
  const review = mode === 'review';
  const [applyReview, applyState] = useApplySteamReviewMutation();
  const [decisions, setDecisions] = useState<Record<string, SyncDecision>>(() =>
    Object.fromEntries(changes.map((change) => [change.source_game_id, defaultDecision(change)])),
  );
  const applyCount = changes.filter((change) => decisions[change.source_game_id] === 'apply').length;
  const time = new Date(syncedAt).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });

  const setAll = (decision: 'apply' | 'skip') =>
    setDecisions(
      Object.fromEntries(
        changes.map((change) => [
          change.source_game_id,
          change.kind === 'unmatched' && decision === 'apply' ? 'skip' : decision,
        ]),
      ),
    );

  const handleConfirm = async () => {
    savingRef.current = true;
    try {
      await applyReview(
        changes.map((change) => ({
          source_game_id: change.source_game_id,
          title: change.title,
          minutes: change.minutes,
          last_played_at: change.last_played_at,
          igdb_id: change.igdb_id,
          decision: decisions[change.source_game_id],
        })),
      ).unwrap();
      onClose();
    } catch {
      // Error shown below; the dialog stays open.
    } finally {
      savingRef.current = false;
    }
  };

  return (
    <>
      <Box
        sx={{
          position: 'relative',
          px: { xs: 2, sm: 3 },
          pt: 2.5,
          pb: 2,
          borderBottom: `1px solid ${palette.borderSubtle}`,
          background: `linear-gradient(135deg, color-mix(in srgb, ${palette.primary} 14%, transparent), transparent 60%)`,
        }}
      >
        <IconButton
          aria-label={t('common.close')}
          onClick={onClose}
          disabled={applyState.isLoading}
          sx={{ position: 'absolute', top: 8, right: 8, width: 40, height: 40 }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
        <Typography variant="overline" sx={{ color: palette.primary, letterSpacing: 1.2, fontWeight: 700 }}>
          {t('steam.title')}
        </Typography>
        <Typography variant="h5" sx={{ fontWeight: 700, pr: 5, fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>
          {review ? t('steam.review.title') : t('steam.report.title')}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
          {t('steam.review.subtitle', { count: changes.length, time })}
        </Typography>
        <SummaryStats
          changes={review ? changes.filter((change) => decisions[change.source_game_id] === 'apply') : changes}
        />
        {!changes.some((change) => change.journal_day || change.session_day) && changes.some((change) => change.kind !== 'unmatched') && (
          <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', mt: 1 }}>
            {t('steam.review.noJournalDays')}
          </Typography>
        )}
        {review && (
          <Stack direction="row" sx={{ mt: 1.5, gap: 1, flexWrap: 'wrap' }}>
            <Button size="small" variant="outlined" startIcon={<CheckIcon />} onClick={() => setAll('apply')}>
              {t('steam.review.applyAll')}
            </Button>
            <Button
              size="small"
              variant="outlined"
              color="inherit"
              startIcon={<CloseIcon />}
              onClick={() => setAll('skip')}
              sx={{ color: 'text.secondary', borderColor: palette.borderMuted }}
            >
              {t('steam.review.skipAll')}
            </Button>
          </Stack>
        )}
      </Box>

      <DialogContent sx={{ px: { xs: 1.5, sm: 3 }, py: 2.5 }}>
        <Stack spacing={3}>
          {applyState.isError && <Alert severity="error">{t('steam.review.applyFailed')}</Alert>}
          {GROUPS.map(({ kind, label, icon: Icon }) => {
            const group = changes.filter((change) => change.kind === kind);
            if (group.length === 0) return null;
            return (
              <Box key={kind}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.25, minWidth: 0 }}>
                  <Icon sx={{ fontSize: 18, color: palette.primary }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {t(label)}
                  </Typography>
                  <Chip size="small" label={group.length} sx={{ height: 20, fontSize: 12 }} />
                </Box>
                <Stack spacing={1}>
                  {group.map((change) => (
                    <ChangeRow
                      key={change.source_game_id}
                      change={change}
                      decision={review ? decisions[change.source_game_id] : undefined}
                      onDecide={
                        review
                          ? (decision) =>
                              setDecisions((previous) => ({ ...previous, [change.source_game_id]: decision }))
                          : undefined
                      }
                    />
                  ))}
                </Stack>
              </Box>
            );
          })}
        </Stack>
      </DialogContent>

      <DialogActions
        sx={{
          px: { xs: 2, sm: 3 },
          py: 2,
          gap: 1,
          flexWrap: 'wrap',
          '& > :not(style)': { ml: 0 },
          borderTop: `1px solid ${palette.borderSubtle}`,
          backgroundColor: palette.footerBg,
        }}
      >
        {review ? (
          <>
            <Typography variant="caption" sx={{ color: 'text.secondary', flex: '1 1 260px', mr: 'auto' }}>
              {t('steam.review.legend')}
            </Typography>
            <Button onClick={onClose} disabled={applyState.isLoading} color="inherit">
              {t('steam.review.later')}
            </Button>
            <Button variant="contained" onClick={() => void handleConfirm()} disabled={applyState.isLoading}>
              {applyState.isLoading
                ? t('common.saving')
                : applyCount > 0
                  ? t('steam.review.confirmCount', { count: applyCount })
                  : t('steam.review.confirm')}
            </Button>
          </>
        ) : (
          <Button variant="contained" onClick={onClose}>
            {t('common.close')}
          </Button>
        )}
      </DialogActions>
    </>
  );
}

// Global Steam sync dialog: review pending changes or see what was just saved.
export function SteamSyncDialog() {
  const dispatch = useAppDispatch();
  const dialog = useAppSelector((state) => state.steamSync.dialog);
  const fullScreen = useIsMobile();
  const close = () => dispatch(closeSteamDialog());
  const savingRef = useRef(false);

  // Closing while saving would hide an error.
  const tryClose = () => {
    if (!savingRef.current) close();
  };
  useCloseOnBack(dialog != null, tryClose);

  return (
    <Dialog
      open={dialog != null}
      onClose={tryClose}
      fullWidth
      maxWidth="md"
      fullScreen={fullScreen}
      slotProps={{ paper: { sx: { maxHeight: { sm: '88vh' }, overflowX: 'hidden', backgroundImage: 'none' } } }}
    >
      {dialog && (
        <SteamSyncDialogBody
          key={dialog.syncedAt}
          mode={dialog.mode}
          changes={dialog.changes}
          syncedAt={dialog.syncedAt}
          onClose={close}
          savingRef={savingRef}
        />
      )}
    </Dialog>
  );
}

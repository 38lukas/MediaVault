'use client';

import { useId, useState } from 'react';
import {
  Checkbox,
  Divider,
  FormControlLabel,
  IconButton,
  Popover,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { KeyboardArrowDownIcon, KeyboardArrowUpIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useCloseOnBack } from '@/lib/useCloseOnBack';
import { useLocale, useT } from '@/i18n';
import { logWords } from '@/i18n/labels';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  formPlaytime,
  patchForm,
  setMilestone,
  setPlayedMinutes,
  setWatchedEpisodes,
  togglePlayedDate,
  toggleRewatchDate,
} from '@/redux/slices/mediaModalSlice';
import { countsAsFinished, isGameType } from '@/types/media';
import { formatDuration } from '@/utils/duration';
import { sanitizeIntegerInput, skipToMinutes } from '../constants';

const MAX_DAY_MINUTES = 24 * 60;

interface JournalDayPopoverProps {
  open: boolean;
  // The last day stays while the popup fades out.
  dateKey: string | null;
  anchorEl: HTMLElement | null;
  onClose: () => void;
}

function formatDayHeading(dateKey: string, locale: string): string {
  return new Date(`${dateKey}T00:00:00`).toLocaleDateString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// Hours and minutes of one day. Keeps what is typed until the field is left, so 600 minutes do not turn into 1 h
// after the second digit.
function DayTimeFields({ dateKey }: { dateKey: string }) {
  const dispatch = useAppDispatch();
  const t = useT();
  const total = useAppSelector((state) => state.mediaModal.form.playedMinutes[dateKey] ?? 0);
  const [draft, setDraft] = useState<{ hours: string; minutes: string } | null>(null);
  const shown = draft ?? {
    hours: total ? String(Math.floor(total / 60)) : '',
    minutes: total ? String(total % 60) : '',
  };
  const change = (part: Partial<typeof shown>) => {
    const next = { ...shown, ...part };
    setDraft(next);
    const minutes = Math.min(MAX_DAY_MINUTES, Number(next.hours || 0) * 60 + Number(next.minutes || 0));
    dispatch(setPlayedMinutes({ key: dateKey, minutes }));
  };
  // Unit sits inside the field; the full name is only read by screen readers.
  const slotProps = (unit: string, name: string) => ({
    htmlInput: { inputMode: 'numeric' as const, pattern: '[0-9]*', 'aria-label': name },
    input: {
      endAdornment: (
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {unit}
        </Typography>
      ),
    },
  });
  const fieldSx = { width: { xs: 'auto', sm: 92 }, flex: { xs: 1, sm: 'none' }, minWidth: 0 };

  return (
    <Stack data-playtime direction="row" spacing={1} useFlexGap onBlur={() => setDraft(null)} sx={{ px: 0.5, pt: 1 }}>
      <TextField
        size="small"
        value={shown.hours}
        onChange={(e) => {
          change({ hours: sanitizeIntegerInput(e.target.value).slice(0, 2) });
          skipToMinutes(e.target);
        }}
        slotProps={slotProps(t('details.hoursUnit'), t('modal.playtimeHours'))}
        sx={fieldSx}
      />
      <TextField
        size="small"
        value={shown.minutes}
        onChange={(e) => change({ minutes: sanitizeIntegerInput(e.target.value).slice(0, 4) })}
        slotProps={slotProps(t('details.minutesUnit'), t('modal.playtimeMinutes'))}
        sx={fieldSx}
      />
    </Stack>
  );
}

// Day popup to log play/watch/read and set start or finish dates.
export function JournalDayPopover({ open, dateKey, anchorEl, onClose }: JournalDayPopoverProps) {
  const dispatch = useAppDispatch();
  const t = useT();
  const locale = useLocale();
  const status = useAppSelector((state) => state.mediaModal.form.status);
  const mediaType = useAppSelector((state) => state.mediaModal.form.mediaType);
  const playedDates = useAppSelector((state) => state.mediaModal.form.playedDates);
  const rewatchDates = useAppSelector((state) => state.mediaModal.form.rewatchDates);
  const startedAt = useAppSelector((state) => state.mediaModal.form.startedAt);
  const finishedAt = useAppSelector((state) => state.mediaModal.form.finishedAt);
  const watchedEpisodes = useAppSelector((state) => state.mediaModal.form.watchedEpisodes);

  const total = useAppSelector((state) => formPlaytime(state.mediaModal.form));
  const synced = useAppSelector((state) => Boolean(state.mediaModal.editingItem?.playtime_synced));
  const headingId = useId();

  useCloseOnBack(open, onClose);
  if (!dateKey) return null;

  const labels = logWords(t, mediaType);
  const isLogged = playedDates.includes(dateKey);
  const isRewatch = rewatchDates.includes(dateKey);
  const isStarted = startedAt === dateKey;
  const isFinished = finishedAt === dateKey;

  const dayEpisodes = watchedEpisodes[dateKey] ?? 0;
  const stepDayEpisodes = (step: number) =>
    dispatch(setWatchedEpisodes({ key: dateKey, episodes: dayEpisodes + step }));

  const ensureLogged = () => {
    if (!playedDates.includes(dateKey)) dispatch(togglePlayedDate(dateKey));
  };

  return (
    <Popover
      open={open}
      anchorEl={anchorEl}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      slotProps={{
        paper: {
          role: 'dialog',
          'aria-modal': true,
          'aria-labelledby': headingId,
          sx: {
            mt: 0.5,
            px: 1.5,
            py: 1.25,
            width: { xs: 280, sm: 'auto' },
            minWidth: 220,
            borderRadius: 2,
            backgroundColor: palette.surfaceElevated,
            border: `1px solid ${palette.border}`,
            boxShadow: palette.shadowFloating,
          },
        },
      }}
    >
      <Stack spacing={0.5}>
        <Typography id={headingId} component="h2" variant="subtitle2" sx={{ fontWeight: 700, px: 0.5, pb: 0.25 }}>
          {formatDayHeading(dateKey, locale)}
        </Typography>
        <Divider sx={{ borderColor: palette.borderMuted }} />
        <FormControlLabel
          sx={{ mx: 0, px: 0.5, minHeight: { xs: 40, sm: 'auto' } }}
          control={
            <Checkbox
              size="small"
              checked={isLogged}
              onChange={() => {
                if (isLogged && (isStarted || isFinished)) {
                  dispatch(
                    patchForm({
                      ...(isStarted ? { startedAt: '' } : {}),
                      ...(isFinished ? { finishedAt: '' } : {}),
                    }),
                  );
                }
                dispatch(togglePlayedDate(dateKey));
              }}
            />
          }
          label={labels.log}
        />
        <FormControlLabel
          sx={{ mx: 0, px: 0.5, minHeight: { xs: 40, sm: 'auto' } }}
          control={
            <Checkbox
              size="small"
              checked={isRewatch}
              onChange={() => dispatch(toggleRewatchDate(dateKey))}
            />
          }
          label={labels.rewatch}
        />
        <FormControlLabel
          sx={{ mx: 0, px: 0.5, minHeight: { xs: 40, sm: 'auto' } }}
          control={
            <Checkbox
              size="small"
              checked={isStarted}
              onChange={(_, checked) => {
                dispatch(patchForm({ startedAt: checked ? dateKey : '' }));
                if (checked) ensureLogged();
              }}
            />
          }
          label={labels.started}
        />
        {/* A shelved or dropped title has no end date. */}
        {countsAsFinished(status) && (
          <FormControlLabel
            sx={{ mx: 0, px: 0.5, minHeight: { xs: 40, sm: 'auto' } }}
            control={
              <Checkbox
                size="small"
                checked={isFinished}
                onChange={(_, checked) => {
                  dispatch(
                    checked
                      ? setMilestone({ field: 'finishedAt', value: dateKey })
                      : patchForm({ finishedAt: '' }),
                  );
                }}
              />
            }
            label={labels.finished}
          />
        )}
        {/* Always there, so the popup keeps its size; an amount also logs the day. */}
        {isGameType(mediaType) && (
          <>
            <DayTimeFields key={dateKey} dateKey={dateKey} />
            <Typography variant="caption" sx={{ color: 'text.secondary', px: 0.5, pt: 0.5 }}>
              {synced ? t('modal.playtimeSteam') : t('modal.playtimeTotal', { time: formatDuration(t, total ?? 0) })}
            </Typography>
          </>
        )}
        {(mediaType === 'Series' || mediaType === 'Anime') && (
          <Stack direction="row" sx={{ px: 0.5, pt: 1, alignItems: 'center' }}>
            <TextField
              size="small"
              label={t('details.episodesWatched')}
              value={watchedEpisodes[dateKey] ?? ''}
              onChange={(e) =>
                dispatch(
                  setWatchedEpisodes({
                    key: dateKey,
                    episodes: Number(sanitizeIntegerInput(e.target.value).slice(0, 4) || 0),
                  }),
                )
              }
              slotProps={{ htmlInput: { inputMode: 'numeric', pattern: '[0-9]*' } }}
              sx={{ width: { xs: 'auto', sm: 124 }, flex: { xs: 1, sm: 'none' }, minWidth: 0, mr: 0.5 }}
            />
            <IconButton
              aria-label={t('details.episodesMore')}
              onClick={() => stepDayEpisodes(1)}
              disabled={dayEpisodes >= 9999}
              sx={{ width: { xs: 40, sm: 34 }, height: { xs: 40, sm: 34 } }}
            >
              <KeyboardArrowUpIcon fontSize="small" />
            </IconButton>
            <IconButton
              aria-label={t('details.episodesLess')}
              onClick={() => stepDayEpisodes(-1)}
              disabled={dayEpisodes <= 0}
              sx={{ width: { xs: 40, sm: 34 }, height: { xs: 40, sm: 34 } }}
            >
              <KeyboardArrowDownIcon fontSize="small" />
            </IconButton>
          </Stack>
        )}
      </Stack>
    </Popover>
  );
}

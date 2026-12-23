'use client';

import {
  Checkbox,
  ClickAwayListener,
  Divider,
  FormControlLabel,
  IconButton,
  Paper,
  Popper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { KeyboardArrowDownIcon, KeyboardArrowUpIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useLocale, useT } from '@/i18n';
import { logWords } from '@/i18n/labels';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  patchForm,
  setMilestone,
  setPlayedMinutes,
  setWatchedEpisodes,
  togglePlayedDate,
  toggleRewatchDate,
} from '@/redux/slices/mediaModalSlice';
import { countsAsFinished, isGameType } from '@/types/media';
import { sanitizeIntegerInput } from '../constants';

const MAX_DAY_MINUTES = 24 * 60;

interface JournalDayPopoverProps {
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

// Day popup to log play/watch/read and set start or finish dates.
export function JournalDayPopover({ dateKey, anchorEl, onClose }: JournalDayPopoverProps) {
  const dispatch = useAppDispatch();
  const t = useT();
  const locale = useLocale();
  const status = useAppSelector((state) => state.mediaModal.form.status);
  const mediaType = useAppSelector((state) => state.mediaModal.form.mediaType);
  const playedDates = useAppSelector((state) => state.mediaModal.form.playedDates);
  const rewatchDates = useAppSelector((state) => state.mediaModal.form.rewatchDates);
  const startedAt = useAppSelector((state) => state.mediaModal.form.startedAt);
  const finishedAt = useAppSelector((state) => state.mediaModal.form.finishedAt);
  const playedMinutes = useAppSelector((state) => state.mediaModal.form.playedMinutes);
  const watchedEpisodes = useAppSelector((state) => state.mediaModal.form.watchedEpisodes);

  const open = Boolean(anchorEl && dateKey);
  if (!open || !dateKey) return null;

  const labels = logWords(t, mediaType);
  const isLogged = playedDates.includes(dateKey);
  const isRewatch = rewatchDates.includes(dateKey);
  const isStarted = startedAt === dateKey;
  const isFinished = finishedAt === dateKey;

  const dayMinutes = playedMinutes[dateKey] ?? 0;
  const setDayTime = (hours: number, minutes: number) =>
    dispatch(
      setPlayedMinutes({ key: dateKey, minutes: Math.min(MAX_DAY_MINUTES, hours * 60 + minutes) }),
    );
  // Unit sits inside the field; the full name is only read by screen readers.
  const timeInputSlotProps = (unit: string, name: string) => ({
    htmlInput: { inputMode: 'numeric' as const, pattern: '[0-9]*', 'aria-label': name },
    input: {
      endAdornment: (
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {unit}
        </Typography>
      ),
    },
  });

  const dayEpisodes = watchedEpisodes[dateKey] ?? 0;
  const stepDayEpisodes = (step: number) =>
    dispatch(setWatchedEpisodes({ key: dateKey, episodes: dayEpisodes + step }));

  const ensureLogged = () => {
    if (!playedDates.includes(dateKey)) dispatch(togglePlayedDate(dateKey));
  };

  return (
    <Popper
      open={open}
      anchorEl={anchorEl}
      placement="bottom-start"
      style={{ zIndex: 1400 }}
      modifiers={[{ name: 'offset', options: { offset: [0, 4] } }]}
    >
      <ClickAwayListener onClickAway={onClose}>
        <Paper
          elevation={0}
          onKeyDown={(event) => {
            // Escape closes only this popup, not the whole dialog.
            if (event.key !== 'Escape') return;
            event.stopPropagation();
            onClose();
          }}
          sx={{
            px: 1.5,
            py: 1.25,
            minWidth: { xs: 0, sm: 220 },
            width: { xs: 'min(280px, calc(100vw - 16px))', sm: 'auto' },
            maxWidth: 'calc(100vw - 16px)',
            borderRadius: 2,
            backgroundImage: 'none',
            backgroundColor: palette.surfaceElevated,
            border: `1px solid ${palette.border}`,
          }}
        >
          <Stack spacing={0.5}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, px: 0.5, pb: 0.25 }}>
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
            {isGameType(mediaType) && isLogged && (
              <Stack direction="row" spacing={1} useFlexGap sx={{ px: 0.5, pt: 1 }}>
                <TextField
                  size="small"
                  value={dayMinutes ? String(Math.floor(dayMinutes / 60)) : ''}
                  onChange={(e) =>
                    setDayTime(
                      Number(sanitizeIntegerInput(e.target.value).slice(0, 2) || 0),
                      dayMinutes % 60,
                    )
                  }
                  slotProps={timeInputSlotProps(t('details.hoursUnit'), t('modal.playtimeHours'))}
                  sx={{ width: { xs: 'auto', sm: 92 }, flex: { xs: 1, sm: 'none' }, minWidth: 0 }}
                />
                <TextField
                  size="small"
                  value={dayMinutes ? String(dayMinutes % 60) : ''}
                  onChange={(e) =>
                    setDayTime(
                      Math.floor(dayMinutes / 60),
                      Number(sanitizeIntegerInput(e.target.value).slice(0, 4) || 0),
                    )
                  }
                  slotProps={timeInputSlotProps(t('details.minutesUnit'), t('modal.playtimeMinutes'))}
                  sx={{ width: { xs: 'auto', sm: 92 }, flex: { xs: 1, sm: 'none' }, minWidth: 0 }}
                />
              </Stack>
            )}
            {(mediaType === 'Series' || mediaType === 'Anime') && isLogged && (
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
        </Paper>
      </ClickAwayListener>
    </Popper>
  );
}

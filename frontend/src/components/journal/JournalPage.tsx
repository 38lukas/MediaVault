'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  MenuItem,
  Select,
  Snackbar,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { SectionDivider } from '@/components/common/SectionDivider';
import { AddIcon, ArrowBackIcon, ArrowForwardIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useLocale, useT } from '@/i18n';
import { monthNames, weekdayNames } from '@/i18n/labels';
import { mediaDisplayTitle, type MediaItem } from '@/types/media';
import { buildMonthGrid, toDateKey } from '@/utils/calendar';
import { getApiErrorMessage } from '@/utils/apiError';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { useGetMediaEntriesQuery, useUpdateMediaEntryMutation } from '@/redux/api';
import { openEditMediaModal, setMediaModalTab } from '@/redux/slices/mediaModalSlice';
import { useIsMobile } from '@/lib/useIsMobile';
import { MOBILE_NAV_HEIGHT } from '@/lib/theme';
import { DayAgenda } from './DayAgenda';
import { DayTooltip, DayCell } from './DayCell';
import { logsByDate } from './dayLogs';
import { LogDayDialog } from './LogDayDialog';
import { dayAmount, isLogged, withoutDay } from './logEntry';

const YEARS_BACK = 10;

// Solid, so the moving background does not show through.
const selectSx = { backgroundColor: palette.surfaceElevated } as const;

// Calm toolbar buttons next to the month and year fields.
const quietButtonSx = { minWidth: 40, px: 1, color: 'text.secondary', flexShrink: 0 } as const;

// The local calendar day; also moves on when the page stays open past midnight.
function useTodayKey(): string {
  const [todayKey, setTodayKey] = useState(() => toDateKey(new Date()));
  useEffect(() => {
    const timer = setInterval(() => setTodayKey(toDateKey(new Date())), 10_000);
    return () => clearInterval(timer);
  }, []);
  return todayKey;
}

// Combined journal: one month calendar of every logged media day.
export function JournalPage() {
  const dispatch = useAppDispatch();
  const t = useT();
  const locale = useLocale();
  const WEEKDAYS = weekdayNames(t);
  const MONTHS = monthNames(locale);
  const isMobile = useIsMobile();
  const username = useAppSelector((state) => state.auth.username);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const { data: items = [], isLoading, isSuccess, isError, error, refetch } = useGetMediaEntriesQuery(undefined, {
    skip: !username,
  });
  const todayKey = useTodayKey();
  const today = new Date(`${todayKey}T00:00:00`);
  const [view, setView] = useState(() => ({
    year: today.getFullYear(),
    month: today.getMonth(),
  }));

  const byDate = useMemo(() => logsByDate(items), [items]);
  const monthPrefix = `${view.year}-${String(view.month + 1).padStart(2, '0')}`;
  let thisMonthLogs = 0;
  let thisMonthDays = 0;
  for (const [key, logs] of byDate) {
    if (!key.startsWith(monthPrefix)) continue;
    thisMonthDays += 1;
    thisMonthLogs += logs.length;
  }
  const agendaDays = isMobile
    ? [...byDate.entries()].filter(([key]) => key.startsWith(monthPrefix)).sort((a, b) => (a[0] < b[0] ? 1 : -1))
    : [];
  const isCurrentMonth = view.year === today.getFullYear() && view.month === today.getMonth();
  const firstYear = Math.min(view.year, today.getFullYear() - YEARS_BACK);
  const years = Array.from(
    { length: today.getFullYear() - firstYear + 1 },
    (_, i) => firstYear + i,
  );

  const shiftMonth = (delta: number) => {
    const date = new Date(view.year, view.month + delta, 1);
    setView({ year: date.getFullYear(), month: date.getMonth() });
  };

  const canLog = isSuccess && !viewingAs;
  // id remounts the dialog, so every opening starts fresh even while the last one fades out.
  const [logging, setLogging] = useState<{ id: number; key: string; anchor: HTMLElement } | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const openerRef = useRef<HTMLElement | null>(null);
  const [undoEntry, undoState] = useUpdateMediaEntryMutation();
  // undo: the entry as saved with the new day; missing once there is nothing left to undo.
  const [notice, setNotice] = useState<{ text: string; undo?: { saved: MediaItem; key: string } } | null>(null);
  const [noticeOpen, setNoticeOpen] = useState(false);

  const openLog = (key: string, anchor: HTMLElement) => {
    openerRef.current = document.activeElement as HTMLElement | null;
    setLogging((prev) => ({ id: (prev?.id ?? 0) + 1, key, anchor }));
    setLogOpen(true);
  };

  const showNotice = (next: NonNullable<typeof notice>) => {
    setNotice(next);
    setNoticeOpen(true);
  };

  const handleLogged = (saved: MediaItem, key: string) => {
    setLogOpen(false);
    if (isMobile) {
      const [year, month] = key.split('-').map(Number);
      setView({ year, month: month - 1 });
    }
    const date = new Date(`${key}T00:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'long' });
    showNotice({
      text: t('journal.log.done', { title: mediaDisplayTitle(saved), date }),
      undo: { saved, key },
    });
  };

  const handleUndo = async () => {
    if (!notice?.undo || undoState.isLoading) return;
    const { saved, key } = notice.undo;
    const removeDay = (entry: MediaItem) =>
      undoEntry({ id: entry.id, body: withoutDay(entry, key), expectedUpdatedAt: entry.updated_at }).unwrap();
    try {
      try {
        await removeDay(saved);
      } catch (undoError) {
        if ((undoError as { status?: unknown }).status !== 412) throw undoError;
        // Changed since (e.g. by a Steam sync): take the day out of the newest version instead,
        // unless that change touched this very day.
        const latest = (await refetch().unwrap()).find((entry) => entry.id === saved.id);
        if (latest && isLogged(latest, key)) {
          if (dayAmount(latest, key) !== dayAmount(saved, key)) {
            showNotice({ text: t('journal.log.undoChanged') });
            return;
          }
          await removeDay(latest);
        }
      }
      showNotice({ text: t('journal.log.undone') });
    } catch (undoError) {
      showNotice({ text: getApiErrorMessage(undoError, t('journal.log.undoFailed'), t), undo: notice.undo });
    } finally {
      // The undo button is gone; go back to the day it was about.
      openerRef.current?.focus();
    }
  };

  const openEntry = (item: MediaItem) => {
    dispatch(openEditMediaModal(item));
    dispatch(setMediaModalTab('journal'));
  };

  return (
    <>
      <SectionDivider label={t('journal.title')} />
      <Stack spacing={2}>
        {isError && (
          <Alert severity="error">{getApiErrorMessage(error, t('journal.loadFailed'), t)}</Alert>
        )}

        <Stack
          direction="row"
          useFlexGap
          sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}
        >
          <Select
            size="small"
            value={view.month}
            onChange={(e) => setView((prev) => ({ ...prev, month: Number(e.target.value) }))}
            sx={{ ...selectSx, minWidth: { xs: 0, sm: 160 }, flex: { xs: '1 1 120px', sm: '0 0 auto' } }}
          >
            {MONTHS.map((name, month) => (
              <MenuItem
                key={name}
                value={month}
                disabled={view.year === today.getFullYear() && month > today.getMonth()}
              >
                {name}
              </MenuItem>
            ))}
          </Select>
          <Select
            size="small"
            value={view.year}
            onChange={(e) => {
              const year = Number(e.target.value);
              const maxMonth = year === today.getFullYear() ? today.getMonth() : 11;
              setView((prev) => ({ year, month: Math.min(prev.month, maxMonth) }));
            }}
            sx={{ ...selectSx, minWidth: { xs: 0, sm: 110 }, flex: { xs: '0 0 92px', sm: '0 0 auto' } }}
          >
            {years.map((year) => (
              <MenuItem key={year} value={year}>
                {year}
              </MenuItem>
            ))}
          </Select>
          <Stack direction="row" spacing={0.5}>
            <Button
              variant="outlined"
              aria-label={t('calendar.previousMonth')}
              onClick={() => shiftMonth(-1)}
              sx={quietButtonSx}
            >
              <ArrowBackIcon fontSize="small" />
            </Button>
            <Button
              variant="outlined"
              aria-label={t('calendar.nextMonth')}
              onClick={() => shiftMonth(1)}
              disabled={isCurrentMonth}
              sx={quietButtonSx}
            >
              <ArrowForwardIcon fontSize="small" />
            </Button>
          </Stack>
          <Button
            variant="outlined"
            onClick={() => setView({ year: today.getFullYear(), month: today.getMonth() })}
            disabled={isCurrentMonth}
            sx={{ ...quietButtonSx, px: 2 }}
          >
            {t('journal.today')}
          </Button>
          {isMobile && canLog && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              aria-haspopup="dialog"
              onClick={(e) => openLog(todayKey, e.currentTarget)}
              sx={{ flex: 1 }}
            >
              {t('journal.log.day')}
            </Button>
          )}
        </Stack>

        <Box sx={{ position: 'relative', minHeight: isLoading ? 480 : undefined }}>
          {isLoading && (
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1,
              }}
            >
              <Loader label={t('loading.journal')} sx={{ py: 0 }} />
            </Box>
          )}

          {isMobile && (
            <Box sx={{ opacity: isLoading ? 0.4 : 1 }}>
              <DayAgenda days={agendaDays} onOpen={openEntry} />
            </Box>
          )}
          <Box
            sx={{
              display: isMobile ? 'none' : 'grid',
              gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
              border: `1px solid ${palette.borderMuted}`,
              borderRadius: 2,
              overflow: 'hidden',
              backgroundColor: palette.surfaceElevated,
              opacity: isLoading ? 0.4 : 1,
            }}
          >
            {WEEKDAYS.map((weekday, i) => (
              <Box
                key={weekday}
                sx={{
                  py: 1,
                  textAlign: 'center',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: 'text.secondary',
                  backgroundColor: palette.surfaceElevated,
                  borderBottom: `1px solid ${palette.borderMuted}`,
                  borderRight: i < 6 ? `1px solid ${palette.borderMuted}` : 'none',
                }}
              >
                {weekday}
              </Box>
            ))}
            {buildMonthGrid(view.year, view.month).map((date, i) => {
              const key = toDateKey(date);
              const logs = byDate.get(key) ?? [];
              const cell = (
                <DayCell
                  date={date}
                  inMonth={date.getMonth() === view.month}
                  isFuture={key > todayKey}
                  isToday={key === todayKey}
                  column={i % 7}
                  rowEnd={i >= 35}
                  logs={logs}
                  onOpen={openEntry}
                  onLog={canLog && key <= todayKey ? (anchor) => openLog(key, anchor) : undefined}
                />
              );
              return (
                <Tooltip
                  key={key}
                  arrow
                  placement="top"
                  enterDelay={200}
                  // Always wrapped: a first entry must not remount the cell and lose its focus.
                  title={logs.length > 0 ? <DayTooltip logs={logs} /> : ''}
                  slotProps={{
                    tooltip: {
                      sx: {
                        backgroundColor: palette.surfaceElevated,
                        border: `1px solid ${palette.border}`,
                        boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
                        maxWidth: 280,
                      },
                    },
                    arrow: {
                      sx: {
                        color: palette.surfaceElevated,
                        '&::before': {
                          border: `1px solid ${palette.border}`,
                          backgroundColor: palette.surfaceElevated,
                          boxSizing: 'border-box',
                        },
                      },
                    },
                  }}
                >
                  {cell}
                </Tooltip>
              );
            })}
          </Box>
        </Box>

        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('journal.monthEntries', { count: thisMonthLogs, month: MONTHS[view.month] })}
          {' · '}
          {t('journal.monthDays', { count: thisMonthDays })}
        </Typography>
      </Stack>

      {logging && canLog && (
        <LogDayDialog
          key={logging.id}
          open={logOpen}
          dateKey={logging.key}
          todayKey={todayKey}
          anchorEl={logging.anchor}
          items={items}
          onDateChange={(key) => setLogging({ ...logging, key })}
          onReload={() => refetch().unwrap()}
          onLogged={handleLogged}
          onClose={() => setLogOpen(false)}
          onExited={() => setLogging(null)}
        />
      )}
      <Snackbar
        key={`${notice?.undo?.saved.id}-${notice?.undo?.key}`}
        open={noticeOpen}
        autoHideDuration={notice?.undo ? 8000 : 4000}
        onClose={(_event, reason) => reason !== 'clickaway' && !undoState.isLoading && setNoticeOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        sx={{ bottom: { xs: `calc(${MOBILE_NAV_HEIGHT}px + env(safe-area-inset-bottom) + 8px)`, sm: 24 } }}
        message={notice?.text}
        slotProps={{
          content: {
            sx: {
              color: 'text.primary',
              backgroundColor: palette.surfaceElevated,
              border: `1px solid ${palette.borderStrong}`,
            },
          },
        }}
        action={
          notice?.undo && (
            <Button size="small" onClick={handleUndo}>
              {t('journal.log.undo')}
            </Button>
          )
        }
      />
    </>
  );
}

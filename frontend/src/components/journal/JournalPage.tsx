'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  Snackbar,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { EmptyState } from '@/components/common/EmptyState';
import { MonthSwitcher, type MonthView } from '@/components/common/MonthSwitcher';
import { LoadError } from '@/components/common/LoadError';
import { SectionDivider } from '@/components/common/SectionDivider';
import { AddIcon, CalendarTodayOutlinedIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useLocale, useT } from '@/i18n';
import { monthNames, statusLabel, weekdayNames } from '@/i18n/labels';
import { STATUSES_BY_TYPE, mediaDisplayTitle, type MediaItem } from '@/types/media';
import { buildMonthGrid, toDateKey } from '@/utils/calendar';
import { getApiErrorMessage } from '@/utils/apiError';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { useGetMediaEntriesQuery, useUpdateMediaEntryMutation } from '@/redux/api';
import {
  openCreateMediaModal,
  openEditMediaModal,
  patchForm,
  setMediaModalTab,
} from '@/redux/slices/mediaModalSlice';
import { useIsMobile } from '@/lib/useIsMobile';
import { useUrlParam } from '@/lib/useUrlParam';
import { MOBILE_NAV_HEIGHT } from '@/lib/theme';
import { DayAgenda } from './DayAgenda';
import { DayTooltip, DayCell } from './DayCell';
import { logsByDate } from './dayLogs';
import { LogDayDialog } from './LogDayDialog';
import { dayAmount, isLogged, withoutDay } from './logEntry';

// "2026-10" in the address; anything else, or a month still to come, falls back to the current month.
function parseMonth(value: string | null, today: Date): MonthView {
  const match = value?.match(/^((?:19|20)\d\d)-(0[1-9]|1[0-2])$/);
  const view = match && { year: Number(match[1]), month: Number(match[2]) - 1 };
  return view && new Date(view.year, view.month, 1) <= today
    ? view
    : { year: today.getFullYear(), month: today.getMonth() };
}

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
  const [monthParam, setMonthParam] = useUrlParam('month');
  const view = parseMonth(monthParam, today);
  const showMonth = (monthKey: string) => setMonthParam(monthKey === todayKey.slice(0, 7) ? null : monthKey);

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
  const isEmpty = isSuccess && byDate.size === 0;

  const canLog = isSuccess && !viewingAs;
  // id remounts the dialog, so every opening starts fresh even while the last one fades out.
  // Day whose list of all titles is open; its tooltip would cover the list.
  const [listDay, setListDay] = useState<string | null>(null);
  const [logging, setLogging] = useState<{ id: number; key: string; anchor: HTMLElement } | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const openerRef = useRef<HTMLElement | null>(null);
  const [undoEntry, undoState] = useUpdateMediaEntryMutation();
  // undo: the entry as saved with the new day; missing once there is nothing left to undo.
  const [notice, setNotice] = useState<{ text: string; undo?: { saved: MediaItem; before: MediaItem; key: string } } | null>(null);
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

  const handleLogged = (saved: MediaItem, before: MediaItem) => {
    if (!logging) return;
    const { key } = logging;
    setLogOpen(false);
    if (isMobile) showMonth(key.slice(0, 7));
    const date = new Date(`${key}T00:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'long' });
    const done = t('journal.log.done', { title: mediaDisplayTitle(saved), date });
    const newStatus = t('journal.log.statusNow', { status: statusLabel(t, saved.status) });
    showNotice({
      text: saved.status === before.status ? done : `${done}. ${newStatus}`,
      undo: { saved, before, key },
    });
  };

  const addTitle = (title: string) => {
    if (!logging) return;
    const { key } = logging;
    setLogOpen(false);
    dispatch(openCreateMediaModal());
    dispatch((_, getState) => {
      const { mediaType } = getState().mediaModal.form;
      dispatch(patchForm({ title, status: STATUSES_BY_TYPE[mediaType][0], playedDates: [key] }));
    });
  };

  const handleUndo = async () => {
    if (!notice?.undo || undoState.isLoading) return;
    const { saved, before, key } = notice.undo;
    const removeDay = (entry: MediaItem) =>
      undoEntry({
        id: entry.id,
        body: withoutDay(entry, saved, before, key),
        expectedUpdatedAt: entry.updated_at,
      }).unwrap();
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
      <SectionDivider level="page" label={t('journal.title')} />
      <Stack spacing={2}>
        {isError && (
          <LoadError message={getApiErrorMessage(error, t('journal.loadFailed'), t)} onRetry={refetch} />
        )}

        <MonthSwitcher
          view={view}
          today={today}
          onChange={({ year, month }) => showMonth(`${year}-${String(month + 1).padStart(2, '0')}`)}
        >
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
        </MonthSwitcher>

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
              {agendaDays.length > 0 ? (
                <DayAgenda days={agendaDays} onOpen={openEntry} />
              ) : (
                isSuccess && (
                  <EmptyState
                    small={!isEmpty}
                    icon={CalendarTodayOutlinedIcon}
                    title={t(isEmpty ? 'journal.empty' : 'journal.noEntriesMonth')}
                    text={isEmpty && canLog && t('journal.emptyHint')}
                  />
                )
              )}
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
                  fontSize: '0.875rem',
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
                  onListChange={(open) => setListDay(open ? key : null)}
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
                  title={logs.length > 0 && listDay !== key ? <DayTooltip logs={logs} /> : ''}
                  slotProps={{
                    tooltip: {
                      sx: {
                        backgroundColor: palette.surfaceElevated,
                        border: `1px solid ${palette.border}`,
                        boxShadow: palette.shadowFloating,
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

        {!(isMobile && agendaDays.length === 0) && (
          <Typography variant="body2" color="textSecondary">
            {isEmpty ? (
              [t('journal.empty'), canLog && t('journal.emptyHintClick')].filter(Boolean).join('. ')
            ) : (
              <>
                {t('journal.monthEntries', { count: thisMonthLogs, month: MONTHS[view.month] })}
                {' · '}
                {t('journal.monthDays', { count: thisMonthDays })}
              </>
            )}
          </Typography>
        )}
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
          onAddTitle={addTitle}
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

'use client';

import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  MenuItem,
  Select,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { SectionDivider } from '@/components/common/SectionDivider';
import { ArrowBackIcon, ArrowForwardIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useLocale, useT } from '@/i18n';
import { monthNames, weekdayNames } from '@/i18n/labels';
import { type MediaItem } from '@/types/media';
import { buildMonthGrid, toDateKey } from '@/utils/calendar';
import { getApiErrorMessage } from '@/utils/apiError';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { useGetMediaEntriesQuery } from '@/redux/api';
import { openEditMediaModal, setMediaModalTab } from '@/redux/slices/mediaModalSlice';
import { useIsMobile } from '@/lib/useIsMobile';
import { DayAgenda } from './DayAgenda';
import { DayTooltip, DayCell } from './DayCell';
import { logsByDate } from './dayLogs';

const YEARS_BACK = 10;

const selectSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: 2,
    backgroundColor: palette.fieldBg,
  },
} as const;

// Combined journal: one month calendar of every logged media day.
export function JournalPage() {
  const dispatch = useAppDispatch();
  const t = useT();
  const locale = useLocale();
  const WEEKDAYS = weekdayNames(t);
  const MONTHS = monthNames(locale);
  const isMobile = useIsMobile();
  const username = useAppSelector((state) => state.auth.username);
  const { data: items = [], isLoading, isError, error } = useGetMediaEntriesQuery(undefined, {
    skip: !username,
  });
  const today = new Date();
  const todayKey = toDateKey(today);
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
          sx={{ alignItems: 'center', flexWrap: 'wrap', gap: { xs: 1, sm: 1.5 } }}
        >
          <Select
            size="small"
            value={view.month}
            onChange={(e) => setView((prev) => ({ ...prev, month: Number(e.target.value) }))}
            sx={{ ...selectSx, minWidth: { xs: 0, sm: 160 }, flex: { xs: '1 1 130px', sm: '0 0 auto' } }}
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
            sx={{ ...selectSx, minWidth: { xs: 0, sm: 110 }, flex: { xs: '0 0 104px', sm: '0 0 auto' } }}
          >
            {years.map((year) => (
              <MenuItem key={year} value={year}>
                {year}
              </MenuItem>
            ))}
          </Select>
          <Button
            variant="contained"
            onClick={() => setView({ year: today.getFullYear(), month: today.getMonth() })}
            disabled={isCurrentMonth}
            sx={{ minHeight: 40 }}
          >
            {t('journal.today')}
          </Button>
          <Box sx={{ flex: 1 }} />
          <Button
            variant="contained"
            aria-label={t('calendar.previousMonth')}
            onClick={() => shiftMonth(-1)}
            sx={{ minWidth: { xs: 44, sm: 48 }, minHeight: 40 }}
          >
            <ArrowBackIcon fontSize="small" />
          </Button>
          <Button
            variant="contained"
            aria-label={t('calendar.nextMonth')}
            onClick={() => shiftMonth(1)}
            disabled={isCurrentMonth}
            sx={{ minWidth: { xs: 44, sm: 48 }, minHeight: 40 }}
          >
            <ArrowForwardIcon fontSize="small" />
          </Button>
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
                  key={key}
                  date={date}
                  inMonth={date.getMonth() === view.month}
                  isFuture={key > todayKey}
                  isToday={key === todayKey}
                  column={i % 7}
                  rowEnd={i >= 35}
                  logs={logs}
                  onOpen={openEntry}
                />
              );
              if (logs.length === 0) return cell;
              return (
                <Tooltip
                  key={key}
                  arrow
                  placement="top"
                  enterDelay={200}
                  title={<DayTooltip logs={logs} />}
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
          {thisMonthLogs} {thisMonthLogs === 1 ? 'entry' : 'entries'} logged in {MONTHS[view.month]}
          {' · '}
          {thisMonthDays} {thisMonthDays === 1 ? 'day' : 'days'}
        </Typography>
      </Stack>
    </>
  );
}

'use client';

import { useState } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { MonthSwitcher } from '@/components/common/MonthSwitcher';
import { CheckIcon, ReplayIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useLocale, useT } from '@/i18n';
import { logWords, monthNames, weekdayNames } from '@/i18n/labels';
import { buildMonthGrid, toDateKey } from '@/utils/calendar';
import { useAppSelector } from '@/redux/hooks';
import { countsAsFinished } from '@/types/media';
import { formatDurationShort } from '@/utils/duration';
import { JournalDayPopover } from './JournalDayPopover';

// Start/finish day markers shown in calendar cells.
const markerSx = {
  width: 16,
  height: 16,
  borderRadius: '50%',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: { xs: '0.6875rem', md: '0.6rem' },
  fontWeight: 700,
  backgroundColor: palette.primary,
  color: palette.primaryContrast,
};


// Month calendar for logging played / watched / read days; readOnly (friend view) only browses.
export function JournalTab({ readOnly = false }: { readOnly?: boolean }) {
  const t = useT();
  const locale = useLocale();
  const WEEKDAYS = weekdayNames(t);
  const MONTHS = monthNames(locale);
  const playedDates = useAppSelector((state) => state.mediaModal.form.playedDates);
  const rewatchDates = useAppSelector((state) => state.mediaModal.form.rewatchDates);
  const status = useAppSelector((state) => state.mediaModal.form.status);
  const mediaType = useAppSelector((state) => state.mediaModal.form.mediaType);
  const startedAt = useAppSelector((state) => state.mediaModal.form.startedAt);
  const finishedAt = useAppSelector((state) => state.mediaModal.form.finishedAt);
  const playedMinutes = useAppSelector((state) => state.mediaModal.form.playedMinutes);
  const today = new Date();
  const todayKey = toDateKey(today);
  const [view, setView] = useState(() => {
    const latest = playedDates.at(-1);
    const date = latest ? new Date(`${latest}T00:00:00`) : today;
    return { year: date.getFullYear(), month: date.getMonth() };
  });
  const [dayMenuOpen, setDayMenuOpen] = useState(false);
  const [dayMenu, setDayMenu] = useState<{ key: string; anchor: HTMLElement } | null>(null);

  const played = new Set(playedDates);
  const rewatch = new Set(rewatchDates);
  const words = logWords(t, mediaType);
  const label = words.log;
  const monthPrefix = `${view.year}-${String(view.month + 1).padStart(2, '0')}`;
  const thisMonthCount = playedDates.filter((key) => key.startsWith(monthPrefix)).length;
  return (
    <Stack spacing={2}>
      <MonthSwitcher view={view} today={today} onChange={setView} compact />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          border: `1px solid ${palette.borderMuted}`,
          borderRadius: 2,
          overflow: 'hidden',
        }}
      >
        {WEEKDAYS.map((weekday, i) => (
          <Box
            key={weekday}
            sx={{
              py: 0.75,
              textAlign: 'center',
              fontSize: '0.8125rem',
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
          const inMonth = date.getMonth() === view.month;
          const isFuture = key > todayKey;
          const isPlayed = played.has(key);
          const isRewatch = rewatch.has(key);
          const minutes = playedMinutes[key] ?? 0;
          const [time, unit] = formatDurationShort(minutes).split(' ');
          const clickable = !isFuture && !readOnly;
          return (
            <Box
              key={key}
              component="button"
              type="button"
              disabled={!clickable}
              aria-pressed={isPlayed}
              aria-haspopup={readOnly ? undefined : 'dialog'}
              aria-label={`${date.toLocaleDateString(locale, { dateStyle: 'full' })}${isPlayed ? `, ${label}` : ''}`}
              onClick={(e) => {
                setDayMenu({ key, anchor: e.currentTarget });
                setDayMenuOpen(true);
              }}
              sx={{
                minHeight: { xs: 56, sm: 54 },
                minWidth: 0,
                p: { xs: 0.4, sm: 0.75 },
                display: 'flex',
                flexDirection: 'column',
                gap: 0.5,
                border: 'none',
                borderRight: i % 7 < 6 ? `1px solid ${palette.borderMuted}` : 'none',
                borderBottom: i < 35 ? `1px solid ${palette.borderMuted}` : 'none',
                backgroundColor: key === todayKey ? palette.selectedBg : 'transparent',
                color: inMonth && !isFuture ? 'text.primary' : palette.textDisabled,
                fontFamily: 'inherit',
                fontSize: { xs: '0.8125rem', sm: '0.9rem' },
                cursor: clickable ? 'pointer' : 'default',
                transition: 'background-color 0.15s ease',
                '&:hover:not(:disabled)': { backgroundColor: palette.borderMuted },
                '&:focus-visible': { outline: `2px solid ${palette.primary}`, outlineOffset: -2 },
              }}
            >
              <Box
                sx={{
                  width: '100%',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  gap: 0.5,
                }}
              >
                {key === startedAt && (
                  <Box component="span" title={words.started} sx={markerSx}>
                    {t('calendar.startedMarker')}
                  </Box>
                )}
                {key === finishedAt && countsAsFinished(status) && (
                  <Box component="span" title={words.finished} sx={markerSx}>
                    {t('calendar.finishedMarker')}
                  </Box>
                )}
                {date.getDate()}
              </Box>
              {isPlayed && (
                <Box
                  component="span"
                  sx={{
                    width: '100%',
                    px: { xs: 0.125, sm: 0.5 },
                    minWidth: 0,
                    overflow: 'hidden',
                    // Seven of these share a phone's width: "↺ 23:55" just fits.
                    justifyContent: { xs: 'center', sm: 'flex-start' },
                    letterSpacing: { xs: 0, sm: 'inherit' },
                    whiteSpace: 'nowrap',
                    borderRadius: 1,
                    textAlign: 'left',
                    fontSize: { xs: isRewatch ? '0.625rem' : '0.6875rem', sm: '0.75rem' },
                    fontWeight: 600,
                    backgroundColor: palette.primary,
                    color: palette.primaryContrast,
                    opacity: inMonth ? 1 : 0.5,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: { xs: 0.125, sm: 0.35 },
                    '& svg': { flexShrink: 0, fontSize: { xs: minutes ? '0.625rem' : '0.875rem', sm: '0.875rem' } },
                  }}
                >
                  {isRewatch && <ReplayIcon aria-hidden />}
                  {/* The word is too long for phones; screen readers get it from the button. */}
                  {!isRewatch && !minutes && <CheckIcon aria-hidden sx={{ display: { sm: 'none' } }} />}
                  <Box component="span" sx={{ display: { xs: minutes ? 'inline' : 'none', sm: 'inline' } }}>
                    {minutes ? time : label}
                    <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                      {minutes ? ` ${unit}` : ''}
                    </Box>
                  </Box>
                </Box>
              )}
            </Box>
          );
        })}
      </Box>

      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {t('journal.daysLogged', {
          count: playedDates.length,
          verb: label.toLocaleLowerCase(locale),
        })}
        {' · '}
        {t('journal.inMonth', { count: thisMonthCount, month: MONTHS[view.month] })}
      </Typography>

      <JournalDayPopover
        open={dayMenuOpen}
        dateKey={dayMenu?.key ?? null}
        anchorEl={dayMenu?.anchor ?? null}
        onClose={() => setDayMenuOpen(false)}
      />
    </Stack>
  );
}

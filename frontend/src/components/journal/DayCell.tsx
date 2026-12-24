'use client';

import { forwardRef, useState } from 'react';
import { Box, IconButton, Stack, Typography } from '@mui/material';
import { AddIcon, ReplayIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useLocale, useT } from '@/i18n';
import { type MediaItem } from '@/types/media';
import { DayEntriesPopover } from './DayEntriesPopover';
import { type DayLog, markerSx, replayLabel } from './dayLogs';

export const MAX_VISIBLE_COVERS = 3;

// Touch devices showing the narrow grid (landscape phones): the whole day cell is tappable.
const TOUCH_CELL_QUERY = '(hover: none) and (min-width: 600px) and (max-width: 899.95px)';

// Larger markers on small screens so the letters stay readable.
const cellMarkerSx = {
  ...markerSx,
  width: { xs: 16, md: 14 },
  height: { xs: 16, md: 14 },
  fontSize: { xs: '0.6875rem', md: '0.55rem' },
};

export function DayTooltip({ logs }: { logs: DayLog[] }) {
  return (
    <Stack spacing={0.25} sx={{ py: 0.25, px: 0.25 }}>
      {logs.map((log) => (
        <Typography key={log.item.id} variant="body2" sx={{ color: palette.textOnDark, lineHeight: 1.35 }}>
          {log.title}
        </Typography>
      ))}
    </Stack>
  );
}

export const DayCell = forwardRef<
  HTMLDivElement,
  {
    date: Date;
    inMonth: boolean;
    isFuture: boolean;
    isToday: boolean;
    column: number;
    rowEnd: boolean;
    logs: DayLog[];
    onOpen: (item: MediaItem) => void;
    // The list with all titles of the day opened or closed.
    onListChange: (open: boolean) => void;
    // Missing when nothing can be logged here (future day, friend view).
    onLog?: (cell: HTMLElement) => void;
  }
>(function DayCell(
  { date, inMonth, isFuture, isToday, column, rowEnd, logs, onOpen, onListChange, onLog, ...props },
  ref,
) {
  const t = useT();
  const locale = useLocale();
  const dayName = date.toLocaleDateString(locale, { dateStyle: 'full' });
  const titles = logs.map((log) => log.title).join(', ');
  const visibleLogs = logs.slice(0, MAX_VISIBLE_COVERS);
  const hasMore = logs.length > MAX_VISIBLE_COVERS;
  // The "+N more" button the popover is anchored to; null = closed.
  const [moreAnchor, setMoreAnchor] = useState<HTMLElement | null>(null);
  const showList = (anchor: HTMLElement | null) => {
    setMoreAnchor(anchor);
    onListChange(anchor != null);
  };
  const moreOpen = moreAnchor != null;
  const isEmpty = logs.length === 0;
  return (
    <Box
      ref={ref}
      {...props}
      data-day=""
      aria-label={titles ? `${dayName}, ${titles}` : dayName}
      onClick={(event) => {
        // Touch phones in landscape: covers are too narrow to tap, so the whole cell is the target.
        if (logs.length === 0 || !event.currentTarget.contains(event.target as Node)) return;
        if (!window.matchMedia(TOUCH_CELL_QUERY).matches) return;
        if (logs.length === 1) onOpen(logs[0].item);
        else showList(event.currentTarget);
      }}
      sx={{
        [`@media ${TOUCH_CELL_QUERY}`]: {
          cursor: 'pointer',
          '& button:not([data-log-day])': { pointerEvents: 'none' },
        },
        position: 'relative',
        '&:hover [data-log-day], & [data-log-day]:focus-visible': { opacity: 1 },
        ...(onLog && isEmpty && { '&:hover': { backgroundColor: palette.borderSubtle } }),
        minHeight: { xs: 72, sm: 96 },
        p: 0.75,
        display: 'flex',
        flexDirection: 'column',
        gap: 0.5,
        borderRight: column < 6 ? `1px solid ${palette.borderMuted}` : 'none',
        borderBottom: rowEnd ? 'none' : `1px solid ${palette.borderMuted}`,
        backgroundColor: isToday ? palette.selectedBg : 'transparent',
        color: inMonth && !isFuture ? 'text.primary' : palette.textDisabled,
        height: '100%',
      }}
    >
      <Box
        sx={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          minHeight: 22,
          fontSize: { xs: '0.75rem', sm: '0.95rem' },
          fontWeight: isToday ? 700 : 500,
          lineHeight: 1.2,
        }}
      >
        {onLog && (
          <IconButton
            data-log-day=""
            disableRipple
            aria-label={t('journal.log.open', { date: dayName })}
            aria-haspopup="dialog"
            onClick={(event) => {
              event.stopPropagation();
              const cell = event.currentTarget.closest<HTMLElement>('[data-day]');
              if (cell) onLog(cell);
            }}
            sx={{
              p: 0,
              width: 22,
              height: 22,
              minWidth: 0,
              minHeight: 0,
              position: 'static',
              color: palette.primary,
              opacity: 0,
              transition: 'opacity 0.15s ease',
              // An empty day is one big target.
              ...(isEmpty && {
                '&::after': { content: '""', position: 'absolute', inset: 0 },
              }),
              '&:focus-visible::after': {
                content: '""',
                position: 'absolute',
                inset: 0,
                outline: `2px solid ${palette.primary}`,
                outlineOffset: -2,
                pointerEvents: isEmpty ? 'auto' : 'none',
              },
              // No hover on touch screens: keep the button visible where the cell itself opens entries.
              '@media (hover: none)': { opacity: isEmpty ? 0 : 0.7 },
            }}
          >
            <AddIcon sx={{ fontSize: '1.15rem' }} />
          </IconButton>
        )}
        <Box component="span" sx={{ ml: 'auto' }}>
          {date.getDate()}
        </Box>
      </Box>
      {visibleLogs.length > 0 && (
        <Box sx={{ display: 'flex', gap: 0.5, width: '100%' }}>
          {visibleLogs.map((log, index) => {
            const showMore = hasMore && index === visibleLogs.length - 1;
            return (
              <Box
                key={log.item.id}
                component="button"
                type="button"
                aria-label={
                  showMore
                    ? t('journal.showAll', { count: logs.length })
                    : [
                        t('journal.open', { title: log.title }),
                        log.started ? t('activity.started') : '',
                        log.finished ? t('activity.finished') : '',
                        log.rewatch ? replayLabel(t, log.item.media_type) : '',
                      ]
                        .filter(Boolean)
                        .join(', ')
                }
                aria-haspopup={showMore ? 'dialog' : undefined}
                aria-expanded={showMore ? moreOpen : undefined}
                onMouseDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();
                  if (showMore) {
                    showList(moreOpen ? null : event.currentTarget);
                    return;
                  }
                  onOpen(log.item);
                }}
                sx={{
                  position: 'relative',
                  // Always one third of the day, so one cover matches three.
                  flex: '0 0 calc((100% - 8px) / 3)',
                  width: 'calc((100% - 8px) / 3)',
                  aspectRatio: '2 / 3',
                  p: 0,
                  border: 'none',
                  borderRadius: 0.75,
                  overflow: 'hidden',
                  cursor: 'pointer',
                  backgroundColor: palette.paper,
                  opacity: inMonth ? 1 : 0.55,
                  fontFamily: 'inherit',
                  '&:hover': { outline: `2px solid ${palette.primary}`, outlineOffset: 1 },
                  '&:focus-visible': { outline: `2px solid ${palette.primary}`, outlineOffset: 1 },
                }}
              >
                {log.item.poster_path ? (
                  <Box
                    component="img"
                    loading="lazy"
                    src={log.item.poster_path}
                    alt=""
                    draggable={false}
                    sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                ) : (
                  <Box
                    sx={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1rem',
                      fontWeight: 700,
                      color: palette.textOnDark,
                    }}
                  >
                    {log.title.slice(0, 1)}
                  </Box>
                )}
                {(log.started || log.finished || log.rewatch) && (
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 2,
                      left: 2,
                      right: 2,
                      zIndex: 2,
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 0.25,
                      pointerEvents: 'none',
                    }}
                  >
                    {log.started && (
                      <Box component="span" title={t('activity.started')} sx={cellMarkerSx}>
                        {t('calendar.startedMarker')}
                      </Box>
                    )}
                    {log.finished && (
                      <Box component="span" title={t('activity.finished')} sx={cellMarkerSx}>
                        {t('calendar.finishedMarker')}
                      </Box>
                    )}
                    {log.rewatch && (
                      <Box component="span" title={replayLabel(t, log.item.media_type)} sx={cellMarkerSx}>
                        <ReplayIcon sx={{ fontSize: { xs: '0.75rem', md: '0.6875rem' } }} />
                      </Box>
                    )}
                  </Box>
                )}
                {showMore && (
                  <Box
                    aria-hidden
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      zIndex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: 'rgba(0,0,0,0.55)',
                      color: palette.textOnDark,
                    }}
                  >
                    <AddIcon sx={{ fontSize: '1.25rem' }} />
                  </Box>
                )}
              </Box>
            );
          })}
        </Box>
      )}
      <DayEntriesPopover
        date={date}
        logs={logs}
        anchorEl={moreAnchor}
        onClose={() => showList(null)}
        onOpen={onOpen}
      />
    </Box>
  );
});

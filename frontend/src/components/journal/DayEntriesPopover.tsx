'use client';

import { Box, ClickAwayListener, Divider, Paper, Popper, Stack, Typography } from '@mui/material';
import { ReplayIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useCloseOnBack } from '@/lib/useCloseOnBack';
import { useLocale, useT } from '@/i18n';
import { type MediaItem } from '@/types/media';
import { type DayLog, markerSx, replayLabel } from './dayLogs';
import { EntryCover } from './EntryCover';

export function DayEntriesPopover({
  date,
  logs,
  anchorEl,
  onClose,
  onOpen,
}: {
  date: Date;
  logs: DayLog[];
  anchorEl: HTMLElement | null;
  onClose: () => void;
  onOpen: (item: MediaItem) => void;
}) {
  const t = useT();
  const locale = useLocale();
  useCloseOnBack(anchorEl != null, onClose);
  if (!anchorEl) return null;
  const heading = date.toLocaleDateString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return (
    <Popper
      open
      anchorEl={anchorEl}
      placement="bottom-start"
      style={{ zIndex: 1400 }}
      modifiers={[{ name: 'offset', options: { offset: [0, 6] } }]}
    >
      <ClickAwayListener onClickAway={onClose}>
        <Paper
          elevation={0}
          sx={{
            p: 1.25,
            width: { xs: 'calc(100vw - 32px)', sm: 280 },
            maxWidth: 'calc(100vw - 32px)',
            maxHeight: 360,
            overflowY: 'auto',
            borderRadius: 2,
            backgroundImage: 'none',
            backgroundColor: palette.surfaceElevated,
            border: `1px solid ${palette.border}`,
          }}
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 700, px: 0.5, pb: 0.75 }}>
            {heading}
          </Typography>
          <Divider sx={{ borderColor: palette.borderMuted, mb: 0.5 }} />
          <Stack spacing={0.25}>
            {logs.map((log) => (
              <Box
                key={log.item.id}
                component="button"
                type="button"
                onClick={() => {
                  onClose();
                  onOpen(log.item);
                }}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  width: '100%',
                  px: 0.5,
                  py: 0.5,
                  minHeight: 40,
                  border: 'none',
                  borderRadius: 1,
                  backgroundColor: 'transparent',
                  color: 'text.primary',
                  fontFamily: 'inherit',
                  textAlign: 'left',
                  cursor: 'pointer',
                  '&:hover': { backgroundColor: palette.selectedBg },
                  '&:focus-visible': { outline: `2px solid ${palette.primary}`, outlineOffset: -2 },
                }}
              >
                <EntryCover src={log.item.poster_path} title={log.title} width={28} />
                <Typography variant="body2" sx={{ flex: 1, lineHeight: 1.3 }}>
                  {log.title}
                </Typography>
                {(log.started || log.finished || log.rewatch) && (
                  <Box sx={{ display: 'flex', gap: 0.25, flexShrink: 0 }}>
                    {log.started && (
                      <Box component="span" title={t('activity.started')} sx={markerSx}>
                        {t('calendar.startedMarker')}
                      </Box>
                    )}
                    {log.finished && (
                      <Box component="span" title={t('activity.finished')} sx={markerSx}>
                        {t('calendar.finishedMarker')}
                      </Box>
                    )}
                    {log.rewatch && (
                      <Box component="span" title={replayLabel(t, log.item.media_type)} sx={markerSx}>
                        <ReplayIcon sx={{ fontSize: '0.6875rem' }} />
                      </Box>
                    )}
                  </Box>
                )}
              </Box>
            ))}
          </Stack>
        </Paper>
      </ClickAwayListener>
    </Popper>
  );
}

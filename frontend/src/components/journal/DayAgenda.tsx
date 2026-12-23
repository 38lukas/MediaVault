'use client';

import { Box, Stack, Typography } from '@mui/material';
import { ReplayIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useLocale, useT } from '@/i18n';
import { type MediaItem } from '@/types/media';
import { type DayLog, markerSx, replayLabel } from './dayLogs';

// Phone view of the journal: one block per logged day of the month, newest first.
export function DayAgenda({
  days,
  onOpen,
}: {
  days: [string, DayLog[]][];
  onOpen: (item: MediaItem) => void;
}) {
  const t = useT();
  const locale = useLocale();
  if (days.length === 0) {
    return (
      <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center', py: 4 }}>
        {t('journal.noEntriesMonth')}
      </Typography>
    );
  }
  return (
    <Stack spacing={1.5}>
      {days.map(([key, logs]) => {
        const [y, m, d] = key.split('-').map(Number);
        const heading = new Date(y, m - 1, d).toLocaleDateString(locale, {
          weekday: 'short',
          day: 'numeric',
        });
        return (
          <Box
            key={key}
            sx={{
              border: `1px solid ${palette.borderMuted}`,
              borderRadius: 2,
              overflow: 'hidden',
            }}
          >
            <Typography
              variant="subtitle2"
              sx={{ px: 1.5, py: 0.75, fontWeight: 700, backgroundColor: palette.surfaceElevated }}
            >
              {heading}
            </Typography>
            {logs.map((log) => (
              <Box
                key={log.item.id}
                component="button"
                type="button"
                onClick={() => onOpen(log.item)}
                aria-label={t('journal.open', { title: log.title })}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  width: '100%',
                  minHeight: 56,
                  px: 1.5,
                  py: 0.75,
                  border: 'none',
                  borderTop: `1px solid ${palette.borderMuted}`,
                  backgroundColor: 'transparent',
                  color: 'text.primary',
                  fontFamily: 'inherit',
                  textAlign: 'left',
                  cursor: 'pointer',
                  '&:active': { backgroundColor: palette.selectedBg },
                }}
              >
                <Box
                  sx={{
                    width: 32,
                    aspectRatio: '2 / 3',
                    flexShrink: 0,
                    borderRadius: 0.5,
                    overflow: 'hidden',
                    backgroundColor: palette.paper,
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
                        fontSize: '0.8rem',
                        fontWeight: 700,
                      }}
                    >
                      {log.title.slice(0, 1)}
                    </Box>
                  )}
                </Box>
                <Typography
                  variant="body2"
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    lineHeight: 1.3,
                    overflowWrap: 'anywhere',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {log.title}
                </Typography>
                {(log.started || log.finished || log.rewatch) && (
                  <Box sx={{ display: 'flex', gap: 0.5, flexShrink: 0 }}>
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
                        <ReplayIcon sx={{ fontSize: '0.7rem' }} />
                      </Box>
                    )}
                  </Box>
                )}
              </Box>
            ))}
          </Box>
        );
      })}
    </Stack>
  );
}

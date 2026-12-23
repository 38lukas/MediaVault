'use client';

import { useState } from 'react';
import { Alert, Box, Button, ButtonBase, IconButton, Tooltip, Typography } from '@mui/material';
import { Unfold } from '@/components/common/Unfold';
import { Loader } from '@/components/layout/Loader';
import { useT } from '@/i18n';
import { mediaTypeLabel } from '@/i18n/labels';
import { ExpandMoreIcon, OpenInNewIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useGetMediaEntriesQuery, useGetUnpricedGamesQuery } from '@/redux/api';
import { useAppDispatch } from '@/redux/hooks';
import { openEditMediaModal } from '@/redux/slices/mediaModalSlice';
import { SettingRow } from '../parts';
import { GroupHeader, Poster } from './parts';

// The ones the user can fix come first.
const REASONS = [
  { reason: 'no_id', color: 'error.main' },
  { reason: 'no_steam_page', color: 'warning.main' },
  { reason: 'no_price', color: 'info.main' },
] as const;

// Games the library value on the profile leaves out, grouped by the reason. A click opens the entry.
export function UnpricedGames() {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <SettingRow
      title={t('settings.unpriced.title')}
      hint={t('settings.unpriced.hint')}
      control={
        <Button
          variant="outlined"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          endIcon={<ExpandMoreIcon sx={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 200ms' }} />}
        >
          {t(open ? 'settings.unpriced.hide' : 'settings.unpriced.show')}
        </Button>
      }
    >
      <Unfold open={open}>
        <UnpricedList />
      </Unfold>
    </SettingRow>
  );
}

function UnpricedList() {
  const t = useT();
  const dispatch = useAppDispatch();
  const { data: games, isError, isFetching, refetch } = useGetUnpricedGamesQuery();
  const { data: entries } = useGetMediaEntriesQuery();

  if (isError && !isFetching) {
    return (
      <Alert severity="error" action={<Button onClick={() => void refetch()}>{t('settings.check.retry')}</Button>}>
        {t('settings.unpriced.failed')}
      </Alert>
    );
  }
  if (!games || !entries) return <Loader label={t('settings.unpriced.loading')} />;
  if (games.length === 0) return <Typography variant="body2">{t('settings.unpriced.none')}</Typography>;

  const entryById = new Map(entries.map((entry) => [entry.id, entry]));
  return REASONS.map(({ reason, color }) => {
    const rows = games
      .filter((game) => game.reason === reason)
      .flatMap((game) => {
        const entry = entryById.get(game.entry_id);
        return entry ? [{ entry, appId: game.steam_app_id }] : [];
      })
      .sort((a, b) => a.entry.title.localeCompare(b.entry.title));
    if (rows.length === 0) return null;
    return (
      <Box key={reason}>
        <GroupHeader label={t(`settings.unpriced.${reason}`)} count={rows.length} color={color} />
        <Typography variant="caption" component="p" sx={{ color: 'text.secondary', px: 1, mb: 0.5 }}>
          {t(`settings.unpriced.${reason}Hint`)}
        </Typography>
        {rows.map(({ entry, appId }) => (
          <Box key={entry.id} sx={{ display: 'flex', alignItems: 'center' }}>
            <ButtonBase
              onClick={() => dispatch(openEditMediaModal(entry))}
              sx={{
                flex: 1,
                minWidth: 0,
                justifyContent: 'flex-start',
                gap: 1.5,
                px: 1,
                py: 0.75,
                borderRadius: 1.5,
                textAlign: 'left',
                fontFamily: 'inherit',
                transition: 'background-color 150ms',
                '&:hover': { backgroundColor: palette.fieldBg },
                '&.Mui-focusVisible': { outline: `2px solid ${palette.primary}`, outlineOffset: -2 },
              }}
            >
              <Poster src={entry.poster_path} />
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                  {entry.title}
                </Typography>
                <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }}>
                  {mediaTypeLabel(t, entry.media_type)}
                </Typography>
              </Box>
            </ButtonBase>
            {appId != null && (
              <Tooltip title={t('settings.unpriced.steamPage')}>
                <IconButton
                  component="a"
                  href={`https://store.steampowered.com/app/${appId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${t('settings.unpriced.steamPage')}: ${entry.title}`}
                  sx={{ width: 40, height: 40, color: 'text.secondary' }}
                >
                  <OpenInNewIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        ))}
      </Box>
    );
  });
}

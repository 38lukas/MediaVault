'use client';

import { Button, Typography } from '@mui/material';
import { formatDuration } from '@/utils/duration';
import { BlockIcon, ReplayIcon } from '@/lib/icons';
import { useT } from '@/i18n';
import { useGetSteamIgnoredQuery, useUnignoreSteamGameMutation } from '@/redux/api';
import { SettingGroup, SettingRow } from '../parts';

// Games a Steam sync leaves alone.
export function IgnoredGames() {
  const t = useT();
  const { data: ignored } = useGetSteamIgnoredQuery();
  const [unignore, unignoreState] = useUnignoreSteamGameMutation();

  return (
    <SettingGroup
      icon={BlockIcon}
      title={t('settings.steam.ignored')}
      hint={t('settings.steam.ignoredHint')}
      summary={ignored ? String(ignored.length) : ''}
    >
      {ignored?.length === 0 && (
        <Typography variant="body2" sx={{ color: 'text.secondary', py: 1.5 }}>
          {t('steam.ignored.empty')}
        </Typography>
      )}
      {ignored?.map((game) => (
        <SettingRow
          key={game.source_game_id}
          title={game.title ?? `Steam app ${game.source_game_id}`}
          note={t('steam.ignored.onSteam', { time: formatDuration(t, game.minutes) })}
          control={
            <Button
              size="small"
              variant="outlined"
              startIcon={<ReplayIcon />}
              disabled={unignoreState.isLoading}
              onClick={() => void unignore(game.source_game_id)}
            >
              {t('steam.ignored.restore')}
            </Button>
          }
        />
      ))}
    </SettingGroup>
  );
}

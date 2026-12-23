'use client';

import { Button, Typography } from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { formatMinutes } from '@/components/steam/steamSyncUtils';
import { ReplayIcon } from '@/lib/icons';
import { useT } from '@/i18n';
import { useGetSteamIgnoredQuery, useUnignoreSteamGameMutation } from '@/redux/api';
import { SettingGroup, SettingRow } from '../parts';
import { SteamConnected } from './SteamConnected';

function IgnoredGames() {
  const t = useT();
  const { data: ignored = [], isLoading } = useGetSteamIgnoredQuery();
  const [unignore, unignoreState] = useUnignoreSteamGameMutation();

  if (isLoading) return <Loader label={t('loading.steamIgnored')} size="section" />;
  if (ignored.length === 0) {
    return (
      <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center', py: 5 }}>
        {t('steam.ignored.empty')}
      </Typography>
    );
  }
  return (
    <SettingGroup>
      {ignored.map((game) => (
        <SettingRow
          key={game.source_game_id}
          title={game.title ?? `Steam app ${game.source_game_id}`}
          hint={t('steam.ignored.onSteam', { time: formatMinutes(game.minutes) })}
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

// Games a Steam sync leaves alone.
export function SteamIgnoredPage() {
  return <SteamConnected>{() => <IgnoredGames />}</SteamConnected>;
}

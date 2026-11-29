'use client';

import { Box, Button, CircularProgress, Divider, Stack, Typography } from '@mui/material';
import { BlockIcon, ReplayIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useT } from '@/i18n';
import { useGetSteamIgnoredQuery, useUnignoreSteamGameMutation } from '@/redux/api';
import { formatMinutes } from '@/components/steam/steamSyncUtils';
import { Card } from './parts';

export function IgnoredCard() {
  const t = useT();
  const { data: ignored, isLoading } = useGetSteamIgnoredQuery();
  const [unignore, unignoreState] = useUnignoreSteamGameMutation();

  return (
    <Card icon={BlockIcon} title={t('steam.ignored.title')} subtitle={t('steam.ignored.subtitle')}>
      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
          <CircularProgress size={22} />
        </Box>
      ) : !ignored || ignored.length === 0 ? (
        <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center', py: 2 }}>
          {t('steam.ignored.empty')}
        </Typography>
      ) : (
        <Stack divider={<Divider flexItem sx={{ borderColor: palette.borderSubtle }} />}>
          {ignored.map((game) => (
            <Box key={game.source_game_id} sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 1 }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {game.title ?? `Steam app ${game.source_game_id}`}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {t('steam.ignored.onSteam', { time: formatMinutes(game.minutes) })}
                </Typography>
              </Box>
              <Button
                size="small"
                startIcon={<ReplayIcon />}
                disabled={unignoreState.isLoading}
                onClick={() => void unignore(game.source_game_id)}
              >
                {t('steam.ignored.restore')}
              </Button>
            </Box>
          ))}
        </Stack>
      )}
    </Card>
  );
}

'use client';

import { Alert, Box, Stack, Typography } from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { AvatarImage } from '@/components/profile/AvatarImage';
import { StarRating } from '@/components/common/StarRating';
import { StatusLabel } from '@/components/common/StatusLabel';
import { panelSx } from '@/lib/theme';
import { useGetFriendEntriesQuery, type FriendEntry } from '@/redux/api';
import { useAppSelector } from '@/redux/hooks';
import { useLocale, useT } from '@/i18n';
import { getApiErrorMessage } from '@/utils/apiError';
import { formatDisplayDate } from '@/utils/date';
import { isMatchableExternalId } from '../constants';

function FriendEntryRow({ entry }: { entry: FriendEntry }) {
  const t = useT();
  const locale = useLocale();
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: { xs: 'wrap', sm: 'nowrap' },
        gap: 1.5,
        p: 1.5,
        ...panelSx,
      }}
    >
      <AvatarImage src={entry.avatar_path} sx={{ width: 40, height: 40, borderRadius: '50%' }} />
      <Box sx={{ flex: 1, minWidth: { xs: 'calc(100% - 60px)', sm: 0 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', columnGap: 1.5, flexWrap: 'wrap' }}>
          <Typography variant="body2" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
            {entry.username}
          </Typography>
          <Typography component="span" variant="caption" sx={{ color: 'text.secondary' }}>
            <StatusLabel status={entry.status} />
          </Typography>
        </Box>
        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.25 }}>
          {t('friendsTab.finished', { date: formatDisplayDate(entry.finished_at, locale) })}
        </Typography>
      </Box>
      {entry.rating != null ? (
        <StarRating value={entry.rating} readOnly size="small" />
      ) : (
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {t('rating.unrated')}
        </Typography>
      )}
    </Box>
  );
}

// Friends who logged the same media (matched by external id), with their status, rating, and finish date.
export function FriendsTab() {
  const t = useT();
  const externalId = useAppSelector((state) => state.mediaModal.form.externalId.trim());
  const matchable = isMatchableExternalId(externalId);
  const { data: entries = [], isFetching, isError, error } = useGetFriendEntriesQuery(
    externalId,
    { skip: !matchable },
  );

  return (
    <Box>
      <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 700 }}>
        {t('friendsTab.title')}
      </Typography>
      {!matchable ? (
        <Typography variant="body2" color="textSecondary">
          {t('friendsTab.pickTitle')}
        </Typography>
      ) : isFetching ? (
        <Loader label={t('loading.friends')} size="inline" />
      ) : isError ? (
        <Alert severity="error">
          {getApiErrorMessage(error, t('friends.loadFailed'), t)}
        </Alert>
      ) : entries.length === 0 ? (
        <Typography variant="body2" color="textSecondary">
          {t('friendsTab.empty')}
        </Typography>
      ) : (
        <Stack spacing={1}>
          {entries.map((entry, index) => (
            <FriendEntryRow key={`${entry.username}:${index}`} entry={entry} />
          ))}
        </Stack>
      )}
    </Box>
  );
}

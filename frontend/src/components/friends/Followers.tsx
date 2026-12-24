'use client';

import { useState } from 'react';
import { Alert, Box, Button } from '@mui/material';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { SectionDivider } from '@/components/common/SectionDivider';
import { InfoMark } from '@/components/settings/parts';
import { useT } from '@/i18n';
import { useAddFriendMutation, useRemoveFollowerMutation } from '@/redux/api';
import type { Follower } from '@/types/friends';
import type { Visibility } from '@/types/media';
import { getApiErrorMessage } from '@/utils/apiError';
import { FRIEND_GRID_SX, FriendCard } from './FriendCard';

// People who added the user but are not in the user's own list: add them too, or take yourself out of theirs.
export function Followers({ followers, visibleTo }: { followers: Follower[]; visibleTo: Visibility }) {
  const t = useT();
  const [addFriend, addState] = useAddFriendMutation();
  const [removeFollower, removeState] = useRemoveFollowerMutation();
  // Kept while the dialog fades out.
  const [leaving, setLeaving] = useState<Follower | null>(null);
  const [asking, setAsking] = useState(false);

  const leaveText = ({ username: name, can_see_me }: Follower) =>
    t(`friends.leaveText.${can_see_me ? 'everyone' : 'hidden'}`, { name });

  const leave = async () => {
    if (leaving) await removeFollower(leaving.username);
    setAsking(false);
  };

  return (
    <Box component="section" sx={{ mt: 5 }}>
      <SectionDivider
        label={t('friends.followers')}
        count={followers.length}
        endAction={<InfoMark text={t(`friends.followersHint.${visibleTo}`)} />}
      />
      {addState.isError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={addState.reset}>
          {getApiErrorMessage(addState.error, t('friends.addFailed'), t)}
        </Alert>
      )}
      {removeState.isError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={removeState.reset}>
          {getApiErrorMessage(removeState.error, t('friends.leaveFailed'), t)}
        </Alert>
      )}
      <Box sx={FRIEND_GRID_SX}>
        {followers.map((follower) => (
          <FriendCard
            key={follower.username}
            name={follower.username}
            avatar={follower.avatar_path}
            small
            removeLabel={t('friends.leaveAria', { name: follower.username })}
            onRemove={() => {
              setLeaving(follower);
              setAsking(true);
            }}
          >
            <Button
              size="small"
              aria-label={t('friends.addBackAria', { name: follower.username })}
              disabled={addState.isLoading}
              onClick={() => void addFriend(follower.username)}
              sx={{ minHeight: { xs: 40, sm: 28 }, my: { xs: -1, sm: 0 }, ml: -1, px: 1, py: 0 }}
            >
              {t('friends.addBack')}
            </Button>
          </FriendCard>
        ))}
      </Box>
      <ConfirmDialog
        open={asking}
        title={t('friends.leaveTitle', { name: leaving?.username ?? '' })}
        text={leaving ? leaveText(leaving) : ''}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('common.remove')}
        pending={removeState.isLoading}
        onCancel={() => setAsking(false)}
        onConfirm={() => void leave()}
      />
    </Box>
  );
}

'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Box, Button, TextField } from '@mui/material';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadError } from '@/components/common/LoadError';
import { SectionDivider } from '@/components/common/SectionDivider';
import { Followers } from '@/components/friends/Followers';
import { FRIEND_GRID_SX, FriendCard } from '@/components/friends/FriendCard';
import { Loader } from '@/components/layout/Loader';
import { PeopleOutlinedIcon, PersonAddOutlinedIcon } from '@/lib/icons';
import { useSwitchLibrary } from '@/lib/useSwitchLibrary';
import { useAppSelector } from '@/redux/hooks';
import {
  useAddFriendMutation,
  useGetFollowersQuery,
  useGetFriendsQuery,
  useGetOwnSettingsQuery,
  useRemoveFriendMutation,
} from '@/redux/api';
import { getApiErrorMessage } from '@/utils/apiError';
import { useT } from '@/i18n';

const FRIEND_LINE = { open: 'friends.viewProfile', waiting: 'friends.waiting', closed: 'friends.closed' } as const;

// Friends page for adding, viewing, and removing friends
export default function FriendsPage() {
  const router = useRouter();
  const t = useT();
  const switchLibrary = useSwitchLibrary();
  const username = useAppSelector((state) => state.auth.username);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);

  const [name, setName] = useState('');
  // Others change what they let in, so every visit asks again and shows the known state meanwhile.
  const options = { skip: !username || Boolean(viewingAs), refetchOnMountOrArgChange: true };
  const { data: friends, isLoading, isError, error, refetch } = useGetFriendsQuery(undefined, options);
  const { data: followers = [] } = useGetFollowersQuery(undefined, options);
  const strangers = followers.filter((follower) => !follower.added_back);
  const { data: ownSettings } = useGetOwnSettingsQuery(undefined, { skip: options.skip });
  const visibleTo = ownSettings?.visible_to ?? 'everyone';
  const [addFriend, addState] = useAddFriendMutation();
  const [removeFriend, removeState] = useRemoveFriendMutation();
  // Kept while the dialog fades out.
  const [removing, setRemoving] = useState('');
  const [asking, setAsking] = useState(false);

  // The friend view is just being opened or left.
  if (viewingAs) return null;

  const addError = addState.isError ? getApiErrorMessage(addState.error, t('friends.addFailed'), t) : null;
  const seesMeOnlyMutually =
    visibleTo === 'mutual' && followers.some((follower) => follower.username === removing && follower.can_see_me);

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || addState.isLoading) return;
    const { error: failed } = await addFriend(trimmed);
    if (!failed) setName('');
  };

  const handleRemove = async () => {
    await removeFriend(removing);
    setAsking(false);
  };

  return (
    <>
      <SectionDivider level="page" label={t('friends.title')} />

      <Box
        component="form"
        onSubmit={handleAdd}
        sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', maxWidth: 480, mb: 3 }}
      >
        <TextField
          label={t('friends.username')}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (addState.isError) addState.reset();
          }}
          size="small"
          autoComplete="off"
          disabled={addState.isLoading}
          error={addError !== null}
          helperText={addError}
          sx={{ flex: 1, minWidth: 0 }}
        />
        <Button
          type="submit"
          variant="contained"
          startIcon={<PersonAddOutlinedIcon />}
          disabled={addState.isLoading || !name.trim()}
        >
          {addState.isLoading ? t('friends.adding') : t('common.add')}
        </Button>
      </Box>

      {isLoading && (
        <Loader label={t('loading.friends')} />
      )}

      {isError && (
        <LoadError message={getApiErrorMessage(error, t('friends.loadFailed'), t)} onRetry={refetch} sx={{ mb: 2 }} />
      )}

      {removeState.isError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={removeState.reset}>
          {getApiErrorMessage(removeState.error, t('friends.removeFailed'), t)}
        </Alert>
      )}

      {friends?.length === 0 && (
        <EmptyState
          small={strangers.length > 0}
          icon={PeopleOutlinedIcon}
          title={t('friends.empty')}
          text={t('friends.emptyText')}
        />
      )}

      {friends && friends.length > 0 && (
        <Box sx={FRIEND_GRID_SX}>
          {friends.map((friend) => (
            <FriendCard
              key={friend.username}
              name={friend.username}
              avatar={friend.avatar_path}
              muted={friend.access !== 'open'}
              onOpen={
                friend.access === 'open'
                  ? () => {
                      switchLibrary(friend.username);
                      router.push('/');
                    }
                  : undefined
              }
              removeLabel={t('friends.removeAria', { name: friend.username })}
              onRemove={() => {
                setRemoving(friend.username);
                setAsking(true);
              }}
            >
              {t(FRIEND_LINE[friend.access])}
            </FriendCard>
          ))}
        </Box>
      )}

      {friends && strangers.length > 0 && <Followers followers={strangers} visibleTo={visibleTo} />}

      <ConfirmDialog
        open={asking}
        title={t('friends.removeTitle', { name: removing })}
        text={t(seesMeOnlyMutually ? 'friends.removeTextMutual' : 'friends.removeText', { name: removing })}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('common.remove')}
        pending={removeState.isLoading}
        onCancel={() => setAsking(false)}
        onConfirm={() => void handleRemove()}
      />
    </>
  );
}

import { useCallback } from 'react';
import { mediaApi } from '@/redux/api';
import { useAppDispatch } from '@/redux/hooks';
import { enterFriendView, exitFriendView } from '@/redux/slices/authSlice';
import { closeMediaModal } from '@/redux/slices/mediaModalSlice';

// Shows a friend's library, or your own again with null. The cached data belongs to the library shown before.
export function useSwitchLibrary(): (friend: string | null) => void {
  const dispatch = useAppDispatch();
  return useCallback(
    (friend) => {
      dispatch(closeMediaModal());
      dispatch(friend ? enterFriendView(friend) : exitFriendView());
      dispatch(mediaApi.util.resetApiState());
    },
    [dispatch],
  );
}

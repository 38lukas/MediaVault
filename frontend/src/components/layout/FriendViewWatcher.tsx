'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Snackbar } from '@mui/material';
import { useT } from '@/i18n';
import { palette } from '@/lib/palette';
import { MOBILE_NAV_HEIGHT } from '@/lib/theme';
import { replaceOverlayEntry } from '@/lib/useCloseOnBack';
import { useSwitchLibrary } from '@/lib/useSwitchLibrary';
import { useAppSelector } from '@/redux/hooks';

// Leaves the friend view when the friends page is opened (link, back button) or when the friend does not let
// you in any more; then it says why.
export function FriendViewWatcher() {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const switchLibrary = useSwitchLibrary();
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const ended = useAppSelector((state) => state.auth.friendViewEnded);
  const [dismissed, setDismissed] = useState<typeof ended>(null);

  // A click on a friend starts the view while the friends page is still open, so only arriving there counts.
  const previousPath = useRef<string | null>(null);
  useEffect(() => {
    const arrived = pathname === '/friends' && previousPath.current !== '/friends';
    previousPath.current = pathname;
    if (arrived && viewingAs) switchLibrary(null);
  }, [pathname, viewingAs, switchLibrary]);

  useEffect(() => {
    if (!ended) return;
    switchLibrary(null);
    // An open entry holds a history entry of its own.
    replaceOverlayEntry();
    router.replace('/friends');
  }, [ended, switchLibrary, router]);

  return (
    <Snackbar
      open={ended !== null && dismissed !== ended}
      autoHideDuration={7000}
      onClose={(_event, reason) => reason !== 'clickaway' && setDismissed(ended)}
      message={ended && t(`friendView.ended.${ended.reason}`, { name: ended.friend })}
      sx={{ bottom: { xs: `calc(${MOBILE_NAV_HEIGHT}px + env(safe-area-inset-bottom) + 8px)`, sm: 24 } }}
      slotProps={{
        content: {
          sx: {
            color: 'text.primary',
            backgroundColor: palette.surfaceElevated,
            border: `1px solid ${palette.borderStrong}`,
          },
        },
      }}
    />
  );
}

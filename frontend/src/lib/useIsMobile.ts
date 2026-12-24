'use client';

import { useMediaQuery, useTheme } from '@mui/material';

// True on phones (below the sm breakpoint, 600px). Use for fullScreen dialogs and layout switches.
export function useIsMobile(): boolean {
  const theme = useTheme();
  return useMediaQuery(theme.breakpoints.down('sm'), { noSsr: true });
}

// True when there is hardly any height, e.g. a phone in landscape or a strongly zoomed window. Dialogs go fullScreen then too.
export function useIsLow(): boolean {
  return useMediaQuery('(max-height: 500px)', { noSsr: true });
}

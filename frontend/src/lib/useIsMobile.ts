'use client';

import { useMediaQuery, useTheme } from '@mui/material';

// True on phones (below the sm breakpoint, 600px). Use for fullScreen dialogs and layout switches.
export function useIsMobile(): boolean {
  const theme = useTheme();
  return useMediaQuery(theme.breakpoints.down('sm'), { noSsr: true });
}

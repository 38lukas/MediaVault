'use client';

import type { ReactNode } from 'react';
import { ButtonBase, type ButtonBaseProps } from '@mui/material';
import { PILL_RADIUS, OUTLINED_SELECTED, TAB_IDLE } from '@/lib/theme';
import { palette } from '@/lib/palette';

interface FilterPillProps extends ButtonBaseProps {
  selected?: boolean;
  dashed?: boolean;
  small?: boolean;
  children: ReactNode;
}

// Round toggle or action used across the library filters. Pass aria-pressed yourself when it is a toggle.
export function FilterPill({ selected = false, dashed = false, small = false, children, sx, ...props }: FilterPillProps) {
  return (
    <ButtonBase
      {...props}
      sx={[
        {
          height: small ? 28 : { xs: 38, sm: 32 },
          px: small ? 1.25 : 1.625,
          gap: 0.75,
          flexShrink: 0,
          borderRadius: `${PILL_RADIUS}px`,
          border: '1px solid',
          borderStyle: dashed ? 'dashed' : 'solid',
          fontSize: '0.8125rem',
          fontWeight: 600,
          whiteSpace: 'nowrap',
          transition: 'border-color 150ms, color 150ms, background-color 150ms',
          '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
          ...(selected ? OUTLINED_SELECTED : TAB_IDLE),
          '&.Mui-focusVisible': { outline: `2px solid ${palette.primary}`, outlineOffset: 2 },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </ButtonBase>
  );
}

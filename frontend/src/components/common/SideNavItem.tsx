'use client';

import type { ElementType, ReactNode } from 'react';
import { Box, ButtonBase, Typography, type ButtonBaseProps } from '@mui/material';
import { palette } from '@/lib/palette';
import { CONTROL_RADIUS, OUTLINED_SELECTED, TAB_IDLE } from '@/lib/theme';

interface SideNavItemProps extends ButtonBaseProps {
  label: string;
  selected: boolean;
  icon?: ElementType;
  // Gray instead of framed in the accent colour, for long lists; only the icon is coloured.
  neutral?: boolean;
  // Short value at the right end: a count or a dot.
  end?: ReactNode;
  // Second line below the label.
  children?: ReactNode;
  // For links: spread component and href.
  component?: ElementType;
  href?: string;
}

// Entry of a navigation list beside the content (lists, settings, achievements); selected looks like the top navigation.
export function SideNavItem({ label, selected, icon: Icon, neutral = false, end, children, ...props }: SideNavItemProps) {
  return (
    <ButtonBase
      aria-current={selected ? 'page' : undefined}
      {...props}
      sx={{
        display: 'flex',
        justifyContent: 'flex-start',
        gap: 1.25,
        width: '100%',
        minHeight: neutral ? 40 : 44,
        px: 1.25,
        py: 0.75,
        border: '1px solid transparent',
        borderRadius: `${CONTROL_RADIUS}px`,
        textAlign: 'left',
        fontFamily: 'inherit',
        transition: 'background-color 150ms, border-color 150ms, color 150ms',
        ...(selected
          ? neutral
            ? { color: palette.textOnDark, backgroundColor: palette.selectedBg }
            : OUTLINED_SELECTED
          : { color: TAB_IDLE.color, '&:hover': { color: palette.textOnDark, backgroundColor: palette.fieldBg } }),
        '&.Mui-focusVisible': { outline: `2px solid ${palette.primary}`, outlineOffset: -2 },
      }}
    >
      {Icon && <Icon sx={{ fontSize: 20, ...(neutral && selected && { color: palette.primary }) }} />}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography component="span" variant="body2" noWrap sx={{ flex: 1, fontWeight: 600 }}>
            {label}
          </Typography>
          {end}
        </Box>
        {children}
      </Box>
    </ButtonBase>
  );
}

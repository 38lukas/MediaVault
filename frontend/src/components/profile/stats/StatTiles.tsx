'use client';

import type { ReactNode } from 'react';
import { Box, ButtonBase, Typography, type ButtonBaseProps } from '@mui/material';
import { palette } from '@/lib/palette';

// Grid shared by the profile's count rows, so all tiles have the same size: 3 on phones, then 4, then one row.
export function StatTiles({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'repeat(3, minmax(0, 1fr))',
          sm: 'repeat(4, minmax(0, 1fr))',
          md: 'repeat(8, minmax(0, 1fr))',
        },
        gap: 0.75,
      }}
    >
      {children}
    </Box>
  );
}

interface StatTileProps {
  value: number;
  label: string;
  total?: boolean;
  // Small glowing dot in the corner.
  dotColor?: string;
  title?: string;
  onClick?: ButtonBaseProps['onClick'];
}

// One count: the number with its label below; clickable when it has onClick.
export function StatTile({ value, label, total = false, dotColor, title, onClick }: StatTileProps) {
  const empty = value === 0;
  const sx = {
    position: 'relative',
    display: 'block',
    minWidth: 0,
    // Tighter where eight tiles just fit, so the longest label is not cut off.
    px: { xs: 1.125, md: 0.75, lg: 1.125 },
    py: 0.75,
    textAlign: 'left',
    borderRadius: 1.5,
    border: `1px solid ${total ? `color-mix(in srgb, ${palette.primary} 45%, transparent)` : palette.borderSubtle}`,
    backgroundColor: total ? `color-mix(in srgb, ${palette.primary} 7%, transparent)` : palette.fieldBg,
  } as const;
  const content = (
    <>
      <Typography
        component="span"
        sx={{
          display: 'block',
          fontSize: '1.125rem',
          fontWeight: 700,
          lineHeight: 1.25,
          fontVariantNumeric: 'tabular-nums',
          color: total ? palette.primary : empty ? palette.textDisabled : palette.textOnDark,
        }}
      >
        {value}
      </Typography>
      <Typography
        component="span"
        noWrap
        sx={{ display: 'block', fontSize: '0.75rem', lineHeight: 1.35, color: 'text.secondary' }}
      >
        {label}
      </Typography>
      {dotColor && (
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            top: 11,
            right: 10,
            width: 7,
            height: 7,
            borderRadius: '50%',
            backgroundColor: dotColor,
            boxShadow: empty ? 'none' : `0 0 8px ${dotColor}`,
            opacity: empty ? 0.35 : 1,
          }}
        />
      )}
    </>
  );
  if (!onClick) return <Box sx={sx}>{content}</Box>;
  return (
    <ButtonBase
      disabled={empty}
      onClick={onClick}
      title={title}
      sx={{
        ...sx,
        transition: 'border-color 150ms, background-color 150ms',
        '&:hover': { borderColor: dotColor ?? palette.borderStrong, backgroundColor: palette.borderSubtle },
        '&.Mui-focusVisible': { outline: `2px solid ${palette.primary}`, outlineOffset: 2 },
      }}
    >
      {content}
    </ButtonBase>
  );
}

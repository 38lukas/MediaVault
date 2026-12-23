'use client';

import type { ReactNode } from 'react';
import { Box, ButtonBase, Typography, type ButtonBaseProps } from '@mui/material';
import { palette } from '@/lib/palette';

// Grid shared by the profile's count rows, so their columns line up: 3 on phones, then 4, then 8.
export function StatTiles({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'repeat(3, minmax(0, 1fr))',
          sm: 'repeat(4, minmax(0, 1fr))',
          lg: 'repeat(8, minmax(0, 1fr))',
        },
        gap: 1,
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
  // Columns the tile spans, to fill the rows of the grid.
  span?: { xs?: number; sm?: number };
  // Small glowing dot in the corner.
  dotColor?: string;
  title?: string;
  onClick?: ButtonBaseProps['onClick'];
}

// One count: the number with its label below; clickable when it has onClick.
export function StatTile({ value, label, total = false, span, dotColor, title, onClick }: StatTileProps) {
  const empty = value === 0;
  const sx = {
    position: 'relative',
    display: 'block',
    minWidth: 0,
    gridColumn: { xs: `span ${span?.xs ?? 1}`, sm: `span ${span?.sm ?? 1}` },
    px: { xs: 1.25, sm: 1.75 },
    py: 1.25,
    textAlign: 'left',
    borderRadius: 2,
    border: `1px solid ${total ? `color-mix(in srgb, ${palette.primary} 45%, transparent)` : palette.borderSubtle}`,
    backgroundColor: total ? `color-mix(in srgb, ${palette.primary} 7%, transparent)` : palette.fieldBg,
  } as const;
  const content = (
    <>
      <Typography
        component="span"
        sx={{
          display: 'block',
          fontSize: '1.375rem',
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
        sx={{ display: 'block', fontSize: { xs: '0.75rem', sm: '0.8125rem' }, lineHeight: 1.4, color: 'text.secondary' }}
      >
        {label}
      </Typography>
      {dotColor && (
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            top: 14,
            right: 14,
            width: 8,
            height: 8,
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

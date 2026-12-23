'use client';

import type { ReactNode } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { palette } from '@/lib/palette';

// Tiles side by side: three, or all six in one row on large screens.
export function PreviewGrid({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(3, minmax(0, 1fr))', lg: 'repeat(6, minmax(0, 1fr))' },
        gap: { xs: 1, sm: 1.5 },
        pt: 1.5,
      }}
    >
      {children}
    </Box>
  );
}

// Picker tile: a live mini preview with its name; the selected one gets a primary border.
export function PreviewOption({
  label,
  preview,
  selected,
  onSelect,
}: {
  label: string;
  preview: ReactNode;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <ButtonBase
      onClick={onSelect}
      aria-pressed={selected}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        justifyContent: 'flex-start',
        minWidth: 0,
        borderRadius: 2,
        overflow: 'hidden',
        border: `2px solid ${selected ? palette.primary : palette.borderSubtle}`,
        backgroundColor: palette.fieldBg,
        transition: 'border-color 150ms',
        '&:hover': { borderColor: selected ? palette.primary : palette.borderStrong },
        '&:focus-visible': { outline: `2px solid ${palette.primary}`, outlineOffset: 2 },
      }}
    >
      <Box sx={{ position: 'relative', height: 96, backgroundColor: palette.surface }}>{preview}</Box>
      <Typography
        variant="body2"
        sx={{ px: 0.25, py: 0.75, fontWeight: 600, overflowWrap: 'anywhere', color: selected ? palette.primary : 'text.primary' }}
      >
        {label}
      </Typography>
    </ButtonBase>
  );
}

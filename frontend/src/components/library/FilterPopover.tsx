'use client';

import { useId, useState, type ReactNode } from 'react';
import { Popover } from '@mui/material';
import { FilterPill } from '@/components/library/FilterPill';
import { ExpandMoreIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { SURFACE_RADIUS } from '@/lib/theme';
import { useCloseOnBack } from '@/lib/useCloseOnBack';

interface FilterPopoverProps {
  label: string;
  // Number of selected values, shown in the pill ("Genre · 2").
  count: number;
  width: number;
  // Mounted only while open.
  children: ReactNode;
}

// Filter pill that opens its options below.
export function FilterPopover({ label, count, width, children }: FilterPopoverProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const id = useId();
  const open = anchor !== null;
  useCloseOnBack(open, () => setAnchor(null));
  return (
    <>
      <FilterPill
        selected={count > 0}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={{ pr: 1 }}
      >
        {count > 0 ? `${label} · ${count}` : label}
        <ExpandMoreIcon
          sx={{
            fontSize: 18,
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 150ms',
            '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
          }}
        />
      </FilterPill>
      <Popover
        id={id}
        open={open}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{
          paper: {
            role: 'dialog',
            'aria-label': label,
            sx: {
              mt: 1,
              p: 1.75,
              width,
              maxHeight: 'min(60vh, 460px)',
              borderRadius: `${SURFACE_RADIUS}px`,
              backgroundColor: palette.surfaceElevated,
              border: `1px solid ${palette.border}`,
              boxShadow: palette.shadowFloating,
            },
          },
        }}
      >
        {children}
      </Popover>
    </>
  );
}

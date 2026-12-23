'use client';

import type { ReactNode } from 'react';
import { Box, IconButton } from '@mui/material';
import { AddIcon, RemoveIcon } from '@/lib/icons';
import { compactFieldSx } from './compactField';

interface StepperProps {
  label: string;
  lessLabel: string;
  moreLabel: string;
  value: number;
  max?: number;
  // Muted text after the number, e.g. "of 10 episodes".
  suffix?: ReactNode;
  readOnly?: boolean;
  onChange: (value: number) => void;
}

// Compact "− 3 +" counter; read-only it is only the number.
export function Stepper({
  label,
  lessLabel,
  moreLabel,
  value,
  max = Infinity,
  suffix,
  readOnly = false,
  onChange,
}: StepperProps) {
  const buttonSx = { width: { xs: 40, sm: 34 }, height: '100%', borderRadius: '7px', color: 'text.primary' };
  return (
    <Box role="group" aria-label={label} sx={{ ...compactFieldSx, fontSize: '0.875rem', px: readOnly ? 1.375 : 0 }}>
      {!readOnly && (
        <IconButton aria-label={lessLabel} disabled={value <= 0} onClick={() => onChange(value - 1)} sx={buttonSx}>
          <RemoveIcon sx={{ fontSize: 18 }} />
        </IconButton>
      )}
      <Box component="span" aria-live="polite" sx={{ minWidth: 16, textAlign: 'center' }}>
        <Box component="span" sx={{ fontWeight: 600 }}>
          {value}
        </Box>
        {suffix && (
          <Box component="span" sx={{ color: 'text.secondary', ml: 0.75 }}>
            {suffix}
          </Box>
        )}
      </Box>
      {!readOnly && (
        <IconButton aria-label={moreLabel} disabled={value >= max} onClick={() => onChange(value + 1)} sx={buttonSx}>
          <AddIcon sx={{ fontSize: 18 }} />
        </IconButton>
      )}
    </Box>
  );
}

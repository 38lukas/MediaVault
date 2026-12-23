'use client';

import { useId } from 'react';
import { Box, Typography, type SxProps, type Theme } from '@mui/material';
import { palette } from '@/lib/palette';

interface ChipColors {
  bg: string;
  border: string;
  color: string;
}

interface ChipPickerProps<T extends string> {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (option: T) => void;
  getSelectedColors: (option: T) => ChipColors;
  // Display text for an option; defaults to the option itself.
  getOptionLabel?: (option: T) => string;
  // Dot in the option's color, and the selected pill glows in it.
  glow?: boolean;
  hideLabel?: boolean;
  sx?: SxProps<Theme>;
}

// Labeled row of pills with a single selected option; native radios bring keyboard and semantics.
export function ChipPicker<T extends string>({
  label,
  options,
  value,
  onChange,
  getSelectedColors,
  getOptionLabel,
  glow = false,
  hideLabel = false,
  sx,
}: ChipPickerProps<T>) {
  const id = useId();
  return (
    <Box sx={sx}>
      {!hideLabel && (
        <Typography
          variant="caption"
          id={`${id}-label`}
          sx={{ color: 'text.secondary', mb: 1, display: 'block', fontWeight: 600 }}
        >
          {label}
        </Typography>
      )}
      {/* Inline pills with margins instead of a flex gap, so they can wrap around a floated cover. */}
      <Box
        role="radiogroup"
        {...(hideLabel ? { 'aria-label': label } : { 'aria-labelledby': `${id}-label` })}
        sx={{ mr: -1, mb: -1 }}
      >
        {options.map((option) => {
          const selected = option === value;
          const colors = getSelectedColors(option);
          return (
            <Box
              key={option}
              component="label"
              sx={{
                position: 'relative',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.875,
                verticalAlign: 'top',
                height: { xs: 36, sm: 32 },
                mr: 1,
                mb: 1,
                px: 1.5,
                borderRadius: 999,
                border: `1px solid ${selected ? (glow ? colors.color : colors.border) : palette.borderMuted}`,
                backgroundColor: selected ? colors.bg : 'transparent',
                color: selected ? colors.color : 'text.secondary',
                boxShadow:
                  selected && glow ? `0 0 14px color-mix(in srgb, ${colors.color} 28%, transparent)` : 'none',
                fontSize: '0.8125rem',
                fontWeight: 600,
                whiteSpace: 'nowrap',
                textTransform: 'capitalize',
                transition: 'background-color 150ms, border-color 150ms, color 150ms, box-shadow 150ms',
                '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
                '&:has(:focus-visible)': { outline: `2px solid ${palette.primary}`, outlineOffset: 2 },
                '&:not(:has(:disabled))': { cursor: 'pointer' },
                ...(!selected && {
                  '@media (hover: hover)': {
                    '&:not(:has(:disabled)):hover': { borderColor: palette.primary, color: palette.primary },
                  },
                }),
              }}
            >
              <Box
                component="input"
                type="radio"
                name={id}
                checked={selected}
                onChange={() => onChange(option)}
                sx={{ position: 'absolute', inset: 0, m: 0, width: '100%', height: '100%', opacity: 0, cursor: 'inherit' }}
              />
              {glow && (
                <Box
                  component="span"
                  aria-hidden
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    backgroundColor: colors.color,
                    boxShadow: `0 0 8px ${colors.color}`,
                  }}
                />
              )}
              {getOptionLabel ? getOptionLabel(option) : option}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

'use client';

import { InputBase, MenuItem } from '@mui/material';
import { Select } from '@/components/common/Select';
import { ExpandMoreIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';

interface PillSelectOption<T extends string | number> {
  value: T;
  label: string;
}

interface PillSelectProps<T extends string | number> {
  value: T;
  options: PillSelectOption<T>[];
  onChange: (value: T) => void;
  // Accessible name; the pill shows only the current value.
  ariaLabel: string;
}

// Compact rounded dropdown for section headers (e.g. as a SectionDivider endAction).
export function PillSelect<T extends string | number>({
  value,
  options,
  onChange,
  ariaLabel,
}: PillSelectProps<T>) {
  return (
    <Select
      value={value}
      onChange={(event) => {
        const next = options.find((option) => String(option.value) === String(event.target.value));
        if (next) onChange(next.value);
      }}
      input={<InputBase />}
      IconComponent={ExpandMoreIcon}
      inputProps={{ 'aria-label': ariaLabel }}
      sx={{
        height: { xs: 36, sm: 30 },
        // The taller target must not push the page down.
        my: { xs: -0.25, sm: 0 },
        borderRadius: 999,
        border: `1px solid ${palette.borderStrong}`,
        backgroundColor: palette.cardBg,
        color: palette.textOnDark,
        fontWeight: 600,
        transition: 'border-color 150ms, color 150ms, background-color 150ms',
        '&:hover, &.Mui-focused': {
          borderColor: palette.primary,
          color: palette.primary,
          backgroundColor: `color-mix(in srgb, ${palette.primary} 10%, transparent)`,
        },
        '& .MuiSelect-select': {
          display: 'flex',
          alignItems: 'center',
          height: '100%',
          boxSizing: 'border-box',
          fontSize: '0.8125rem', // also on phones: this is no input, so iOS does not zoom in
          py: 0,
          pl: 1.5,
          pr: '30px !important',
          backgroundColor: 'transparent !important',
        },
        '& .MuiSelect-icon': { right: 8, fontSize: '1.1rem', color: 'inherit' },
      }}
    >
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </Select>
  );
}

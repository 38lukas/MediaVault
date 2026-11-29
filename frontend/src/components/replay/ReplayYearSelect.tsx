'use client';

import { FormControl, InputLabel, MenuItem, Select } from '@mui/material';
import { useT } from '@/i18n';

interface ReplayYearSelectProps {
  id: string;
  year: number;
  years: number[] | undefined;
  onChange: (year: number) => void;
}

// Year dropdown for the replay; always offers the selected year, even before the years have loaded.
export function ReplayYearSelect({ id, year, years, onChange }: ReplayYearSelectProps) {
  const t = useT();
  const options = years?.includes(year) ? years : [year, ...(years ?? [])].sort((a, b) => b - a);
  const labelId = `${id}-label`;

  return (
    <FormControl size="small" sx={{ minWidth: 120 }}>
      <InputLabel id={labelId}>{t('replay.year')}</InputLabel>
      <Select
        labelId={labelId}
        label={t('replay.year')}
        value={year}
        onChange={(event) => onChange(Number(event.target.value))}
      >
        {options.map((option) => (
          <MenuItem key={option} value={option}>
            {option}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}

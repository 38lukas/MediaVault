'use client';

import type { ReactNode } from 'react';
import { Button, MenuItem, Stack } from '@mui/material';
import { Select } from '@/components/common/Select';
import { ArrowBackIcon, ArrowForwardIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useLocale, useT } from '@/i18n';
import { monthNames } from '@/i18n/labels';

const YEARS_BACK = 10;

export type MonthView = { year: number; month: number };

// Solid, so the moving background does not show through.
const selectSx = { backgroundColor: palette.surfaceElevated } as const;

// Calm toolbar buttons next to the month and year fields.
const quietButtonSx = { minWidth: 40, px: 1, color: 'text.secondary', flexShrink: 0 } as const;

// Month and year fields with arrows and "today" above a journal calendar; never goes past the current month.
export function MonthSwitcher({
  view,
  today,
  onChange,
  compact = false,
  children,
}: {
  view: MonthView;
  today: Date;
  onChange: (view: MonthView) => void;
  // Stays in one row on phones, without "today".
  compact?: boolean;
  // More buttons at the end of the row.
  children?: ReactNode;
}) {
  const t = useT();
  const months = monthNames(useLocale());
  const current: MonthView = { year: today.getFullYear(), month: today.getMonth() };
  const isCurrentMonth = view.year === current.year && view.month === current.month;
  const firstYear = Math.min(view.year, current.year - YEARS_BACK);
  const years = Array.from({ length: current.year - firstYear + 1 }, (_, i) => firstYear + i);

  const shiftMonth = (delta: number) => {
    const date = new Date(view.year, view.month + delta, 1);
    onChange({ year: date.getFullYear(), month: date.getMonth() });
  };

  return (
    <Stack direction="row" useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
      <Select
        size="small"
        value={view.month}
        onChange={(e) => onChange({ ...view, month: Number(e.target.value) })}
        inputProps={{ 'aria-label': t('calendar.month') }}
        sx={{ ...selectSx, minWidth: { xs: 0, sm: 160 }, flex: { xs: '1 1 120px', sm: '0 0 auto' } }}
      >
        {months.map((name, month) => (
          <MenuItem key={name} value={month} disabled={view.year === current.year && month > current.month}>
            {name}
          </MenuItem>
        ))}
      </Select>
      <Select
        size="small"
        value={view.year}
        onChange={(e) => {
          const year = Number(e.target.value);
          onChange({ year, month: year === current.year ? Math.min(view.month, current.month) : view.month });
        }}
        inputProps={{ 'aria-label': t('calendar.year') }}
        sx={{ ...selectSx, minWidth: { xs: 0, sm: 110 }, flex: { xs: '0 0 92px', sm: '0 0 auto' } }}
      >
        {years.map((year) => (
          <MenuItem key={year} value={year}>
            {year}
          </MenuItem>
        ))}
      </Select>
      <Stack direction="row" spacing={0.5}>
        <Button
          variant="outlined"
          aria-label={t('calendar.previousMonth')}
          onClick={() => shiftMonth(-1)}
          sx={quietButtonSx}
        >
          <ArrowBackIcon fontSize="small" />
        </Button>
        <Button
          variant="outlined"
          aria-label={t('calendar.nextMonth')}
          onClick={() => shiftMonth(1)}
          disabled={isCurrentMonth}
          sx={quietButtonSx}
        >
          <ArrowForwardIcon fontSize="small" />
        </Button>
      </Stack>
      <Button
        variant="outlined"
        onClick={() => onChange(current)}
        disabled={isCurrentMonth}
        sx={{ ...quietButtonSx, px: 2, ...(compact && { display: { xs: 'none', sm: 'inline-flex' } }) }}
      >
        {t('journal.today')}
      </Button>
      {children}
    </Stack>
  );
}

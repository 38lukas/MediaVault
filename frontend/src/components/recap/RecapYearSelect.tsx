'use client';

import { PillSelect } from '@/components/common/PillSelect';
import { useT } from '@/i18n';

interface RecapYearSelectProps {
  year: number;
  years: number[] | undefined;
  onChange: (year: number) => void;
}

// Year pill for the recap; always offers the selected year, even before the years have loaded.
export function RecapYearSelect({ year, years, onChange }: RecapYearSelectProps) {
  const t = useT();
  const options = years?.includes(year) ? years : [year, ...(years ?? [])].sort((a, b) => b - a);

  return (
    <PillSelect
      value={year}
      options={options.map((option) => ({ value: option, label: String(option) }))}
      onChange={onChange}
      ariaLabel={t('recap.year')}
    />
  );
}

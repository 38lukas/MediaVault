'use client';

import { PillSelect } from '@/components/common/PillSelect';
import { useT } from '@/i18n';

interface ReplayYearSelectProps {
  year: number;
  years: number[] | undefined;
  onChange: (year: number) => void;
}

// Year pill for the replay; always offers the selected year, even before the years have loaded.
export function ReplayYearSelect({ year, years, onChange }: ReplayYearSelectProps) {
  const t = useT();
  const options = years?.includes(year) ? years : [year, ...(years ?? [])].sort((a, b) => b - a);

  return (
    <PillSelect
      value={year}
      options={options.map((option) => ({ value: option, label: String(option) }))}
      onChange={onChange}
      ariaLabel={t('replay.year')}
    />
  );
}

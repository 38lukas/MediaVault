'use client';

import type { ReactNode } from 'react';
import { Box, ButtonBase, Skeleton } from '@mui/material';
import { InfoMark } from '@/components/settings/parts';
import { useLocale, useT } from '@/i18n';
import { palette } from '@/lib/palette';
import { useGetLibraryValueQuery } from '@/redux/api';
import type { StatFigure } from '@/types/profile';
import { statText, useStatFormat } from './format';

// These cover single journal days instead of titles.
const PER_LOG = new Set(['tracked_minutes', 'session_average', 'tracked_episodes', 'episodes_per_day']);

// Note for numbers that cover only part of the titles.
export function useCoverage() {
  const t = useT();
  const locale = useLocale();
  return ({ key, covered, total }: { key: string; covered?: number; total?: number }) =>
    covered == null || total == null
      ? null
      : t(PER_LOG.has(key) ? 'stats.partOfLogs' : 'stats.partOf', {
          covered: covered.toLocaleString(locale),
          total: total.toLocaleString(locale),
        });
}

// Title that opens its entry.
export function EntryButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <ButtonBase
      onClick={onClick}
      disableRipple
      sx={{
        font: 'inherit',
        textAlign: 'left',
        verticalAlign: 'top',
        overflowWrap: 'anywhere',
        // Finger-sized without making the row taller.
        position: 'relative',
        '&::after': { content: '""', position: 'absolute', inset: '-6px 0' },
        '&:hover, &.Mui-focusVisible': { color: palette.primary },
        '&.Mui-focusVisible': { outline: `2px solid ${palette.primary}`, outlineOffset: 2, borderRadius: 0.5 },
      }}
    >
      {children}
    </ButtonBase>
  );
}

function FigureRow({ label, info, value, details }: {
  label: string;
  info?: string;
  value: ReactNode;
  details?: ReactNode[];
}) {
  const shown = (details ?? []).filter(Boolean);
  return (
    <Box sx={{ py: 0.75, borderBottom: `1px solid ${palette.borderSubtle}`, fontSize: '0.875rem', lineHeight: 1.45 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
        <Box component="dt" sx={{ color: 'text.secondary' }}>
          {label} {info && <InfoMark text={info} />}
        </Box>
        <Box component="dd" sx={{ m: 0, fontWeight: 700, textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
          {value}
        </Box>
      </Box>
      {shown.length > 0 && (
        <Box component="dd" sx={{ m: 0, fontSize: '0.75rem', color: 'text.secondary' }}>
          {shown.map((detail, index) => (
            <span key={index}>
              {index > 0 && ' · '}
              {detail}
            </span>
          ))}
        </Box>
      )}
    </Box>
  );
}

// Dense list of label and value, in as many columns as fit.
export function StatFigures({ figures, onOpenEntry, children }: {
  figures: StatFigure[];
  onOpenEntry: (id: number) => void;
  children?: ReactNode;
}) {
  const t = useT();
  const format = useStatFormat();
  const coverage = useCoverage();
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))',
        columnGap: 4,
      }}
    >
      {figures.map((figure) => {
        const { key, unit, value, name, entry_id, start, end } = figure;
        const dates = start && value != null && [start, end].filter((day) => day != null).map(format.date).join(' – ');
        return (
          <FigureRow
            key={key}
            label={statText(t, 'figure', key) ?? key}
            info={statText(t, 'info', key)}
            value={value != null ? format.value(value, unit) : start && format.date(start)}
            details={[
              name && (entry_id != null ? <EntryButton onClick={() => onOpenEntry(entry_id)}>{name}</EntryButton> : name),
              dates,
              coverage(figure),
            ]}
          />
        );
      })}
      {children}
    </Box>
  );
}

// Library value, loaded on its own because new prices take seconds; the placeholders keep the rows in place.
export function LibraryValueFigures() {
  const t = useT();
  const locale = useLocale();
  const format = useStatFormat();
  const { data, isLoading } = useGetLibraryValueQuery();
  if (!isLoading && !(data && data.cents > 0)) return null;
  return (
    <>
      <FigureRow
        label={t('profile.libraryValue')}
        info={t('stats.info.library_value')}
        value={
          data ? (
            // Without cents, like on the profile.
            (data.cents / 100).toLocaleString(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
          ) : (
            <Skeleton width={64} />
          )
        }
        details={[data ? t('stats.partOfGames', { covered: data.priced, total: data.games }) : <Skeleton key="part" width={120} />]}
      />
      <FigureRow
        label={t('stats.figure.price_average')}
        value={data ? format.value(data.cents / data.priced, 'cents') : <Skeleton width={64} />}
      />
    </>
  );
}

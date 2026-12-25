'use client';

import { useState } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { Unfold } from '@/components/common/Unfold';
import { InfoMark } from '@/components/settings/parts';
import { useLocale, useT } from '@/i18n';
import { ExpandMoreIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { rarityOf } from '@/lib/rarity';
import { useRatingDisplay } from '@/lib/useRatingFormat';
import type { StatRow, StatTable } from '@/types/profile';
import { EntryButton, useCoverage } from './StatFigures';
import { statText, useStatFormat } from './format';

const VISIBLE_ROWS = 7;

// Ratings that share a rarity become one row; counts and shares add up.
function mergeRarities(rows: StatRow[]): StatRow[] {
  const merged = new Map<string, StatRow>();
  for (const row of rows) {
    const rarity = rarityOf(Number(row.name));
    const before = merged.get(rarity);
    merged.set(
      rarity,
      before ? { ...before, values: before.values.map((value, i) => (value ?? 0) + (row.values[i] ?? 0)) } : row,
    );
  }
  return [...merged.values()];
}

interface StatTableProps {
  table: StatTable;
  onOpenEntry: (id: number) => void;
}

// One list: name on the left, its numbers on the right, a thin bar for the first number. Long lists are folded.
function StatTableView({ table, onOpenEntry }: StatTableProps) {
  const t = useT();
  const locale = useLocale();
  const format = useStatFormat();
  const coverage = useCoverage();
  const [open, setOpen] = useState(false);
  const rarities = useRatingDisplay() === 'rarity' && table.names === 'rating';
  const { key, names, columns } = table;
  const rows = rarities ? mergeRarities(table.rows) : table.rows;
  const size = rarities ? rows.length : table.size;
  // One more row takes no more space than the button that would hide it.
  // The gaps are the only table of their section, so there is nothing to keep level with.
  const visible = names === 'gap' || rows.length <= VISIBLE_ROWS + 1 ? rows : rows.slice(0, VISIBLE_ROWS);
  const folded = rows.slice(visible.length);
  // Bars only where they compare amounts; years and averages would all look the same.
  const barColumn = columns[0].unit === 'count' || columns[0].unit === 'minutes';
  const max = Math.max(...rows.map((row) => row.values[0] ?? 0));
  const grid = {
    display: 'grid',
    gridTemplateColumns: `minmax(0, 1fr) repeat(${columns.length}, minmax(3.25rem, max-content))`,
    columnGap: 1.25,
  } as const;
  const info = statText(t, 'info', key);
  const note = [
    coverage(table),
    size > rows.length ? t('stats.firstOf', { count: rows.length, total: size.toLocaleString(locale) }) : null,
  ].filter(Boolean);

  const renderRow = (row: StatRow, index: number) => (
    <Box
      key={`${row.entry_id ?? row.name}-${index}`}
      role="row"
      sx={{
        gridColumn: '1 / -1',
        display: 'grid',
        gridTemplateColumns: 'subgrid',
        py: 0.5,
        borderBottom: `1px solid ${palette.borderSubtle}`,
        ...(barColumn && max > 0 && {
          backgroundImage: `linear-gradient(color-mix(in srgb, ${palette.primary} 55%, transparent) 0 0)`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'left bottom',
          backgroundSize: `${((row.values[0] ?? 0) / max) * 100}% 2px`,
        }),
      }}
    >
      <Box role="rowheader" sx={{ pl: 0.75, minWidth: 0, overflowWrap: 'anywhere' }}>
        {row.entry_id != null ? (
          <EntryButton onClick={() => onOpenEntry(row.entry_id!)}>{row.name}</EntryButton>
        ) : (
          format.name(row.name, names)
        )}
      </Box>
      {row.values.map((value, column) => (
        <Box
          key={columns[column].key}
          role="cell"
          sx={{
            pr: column === columns.length - 1 ? 0.75 : 0,
            textAlign: 'right',
            whiteSpace: 'nowrap',
            fontVariantNumeric: 'tabular-nums',
            fontWeight: column === 0 ? 700 : 400,
            color: value == null ? palette.textDisabled : column === 0 ? palette.textOnDark : 'text.secondary',
          }}
        >
          {value == null ? '–' : format.value(value, columns[column].unit)}
        </Box>
      ))}
    </Box>
  );

  return (
    <Box sx={{ minWidth: 0, fontSize: '0.875rem', lineHeight: 1.45 }}>
      <Typography component="h3" sx={{ fontSize: '0.875rem', fontWeight: 700, color: palette.primary }}>
        {statText(t, 'table', key) ?? key} {info && <InfoMark text={info} />}
      </Typography>
      {note.length > 0 && (
        <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>{note.join(' · ')}</Typography>
      )}
      <Box role="table" aria-label={statText(t, 'table', key) ?? key}>
        <Box sx={grid}>
          <Box
            role="row"
            sx={{
              gridColumn: '1 / -1',
              display: 'grid',
              gridTemplateColumns: 'subgrid',
              py: 0.5,
              fontSize: '0.75rem',
              color: 'text.secondary',
              borderBottom: `1px solid ${palette.borderStrong}`,
            }}
          >
            <span role="columnheader" />
            {columns.map((column, index) => (
              <Box
                key={column.key}
                role="columnheader"
                sx={{ textAlign: 'right', pr: index === columns.length - 1 ? 0.75 : 0 }}
              >
                {statText(t, 'column', column.key) ?? column.key}
              </Box>
            ))}
          </Box>
          {visible.map(renderRow)}
        </Box>
        {folded.length > 0 && (
          <Unfold open={open}>
            <Box sx={grid}>{folded.map(renderRow)}</Box>
          </Unfold>
        )}
      </Box>
      {folded.length > 0 && (
        <ButtonBase
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          disableRipple
          sx={{
            gap: 0.5,
            minHeight: { xs: 40, sm: 32 },
            pl: 0.75,
            fontFamily: 'inherit',
            fontSize: '0.8125rem',
            color: 'text.secondary',
            '&:hover': { color: palette.textOnDark },
            '&.Mui-focusVisible': { outline: `2px solid ${palette.primary}` },
          }}
        >
          {open ? t('stats.showLess') : t('stats.showMore', { count: folded.length })}
          <ExpandMoreIcon sx={{ fontSize: '1.1rem', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 260ms' }} />
        </ButtonBase>
      )}
    </Box>
  );
}

export function StatTables({ tables, onOpenEntry }: { tables: StatTable[]; onOpenEntry: (id: number) => void }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 400px), 1fr))',
        alignItems: 'start',
        columnGap: 4,
        rowGap: 3,
      }}
    >
      {tables.map((table) => (
        <StatTableView key={table.key} table={table} onOpenEntry={onOpenEntry} />
      ))}
    </Box>
  );
}

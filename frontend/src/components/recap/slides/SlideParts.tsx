'use client';

import { type ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { TYPE_FILTER_ICONS } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useT } from '@/i18n';
import { type TypeFilter } from '@/types/media';
import type { RecapCountGroup } from '@/types/profile';
import { groupLabel } from './format';

export function SlideHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: ReactNode; subtitle?: ReactNode }) {
  return (
    <Box sx={{ textAlign: 'center', mb: { xs: 3, md: 4 } }}>
      <Typography
        variant="overline"
        sx={{ color: palette.primary, fontWeight: 700, letterSpacing: 2, lineHeight: 1.5 }}
      >
        {eyebrow}
      </Typography>
      <Typography
        variant="h4"
        component="h2"
        sx={{ fontWeight: 800, lineHeight: 1.15, fontSize: { xs: '1.6rem', md: '2.2rem' } }}
      >
        {title}
      </Typography>
      {subtitle && (
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}

export function Highlight({ children }: { children: ReactNode }) {
  return (
    <Box component="span" sx={{ color: palette.primary }}>
      {children}
    </Box>
  );
}

export function BigStat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <Box sx={{ textAlign: 'center', minWidth: 120 }}>
      <Typography
        component="p"
        sx={{
          fontWeight: 800,
          color: palette.primary,
          lineHeight: 1,
          fontSize: { xs: '2.6rem', md: '3.6rem' },
        }}
      >
        {value}
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 0.75 }}>
        {label}
      </Typography>
    </Box>
  );
}

export function StatRow({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: { xs: 3, md: 6 },
      }}
    >
      {children}
    </Box>
  );
}

// Card with a small caption, used for the secondary facts under a chart.
export function FactCard({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <Box
      sx={{
        flex: '1 1 12rem',
        minWidth: 0,
        px: 2,
        py: 1.5,
        borderRadius: 2,
        border: `1px solid ${palette.borderSubtle}`,
        backgroundColor: 'rgba(0,0,0,0.25)',
      }}
    >
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.25 }}>
        {caption}
      </Typography>
      <Typography sx={{ fontWeight: 700 }}>{children}</Typography>
    </Box>
  );
}

// Vertical bars with labels; the highest bar is drawn in the primary color.
export function ColumnChart({ bars }: { bars: { label: string; value: number; title: string }[] }) {
  const max = Math.max(0, ...bars.map((bar) => bar.value));
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: { xs: 0.5, sm: 1 }, height: 180, width: '100%' }}>
      {bars.map((bar) => {
        const top = max > 0 && bar.value === max;
        return (
          <Box
            key={bar.label}
            title={bar.title}
            sx={{
              flex: 1,
              minWidth: 0,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: 0.5,
            }}
          >
            <Typography variant="caption" sx={{ color: top ? palette.primary : 'text.secondary', fontWeight: 600 }}>
              {bar.value > 0 ? bar.value : ''}
            </Typography>
            <Box
              sx={{
                width: '100%',
                maxWidth: 36,
                height: `${max === 0 ? 0 : (bar.value / max) * 100}%`,
                minHeight: 3,
                borderRadius: '4px 4px 1px 1px',
                backgroundColor: top ? palette.primary : bar.value > 0 ? 'rgba(255,255,255,0.28)' : palette.borderMuted,
                transition: 'height 0.4s ease',
              }}
            />
            <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.2 }}>
              {bar.label}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}

// Ranked top list with horizontal bars, one per name.
export function RankList({ group }: { group: RecapCountGroup }) {
  const t = useT();
  const max = Math.max(1, ...group.items.map((item) => item.count));
  return (
    <Box sx={{ flex: '1 1 15rem', minWidth: 0, maxWidth: 360 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.25, color: palette.primary }}>
        {groupLabel(t, group.label)}
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {group.items.map((item, index) => (
          <Box key={item.name}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mb: 0.4 }}>
              <Typography variant="body2" noWrap sx={{ fontWeight: index === 0 ? 700 : 500 }}>
                {index + 1}. {item.name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {item.count}
              </Typography>
            </Box>
            <Box sx={{ height: 6, borderRadius: 3, backgroundColor: palette.borderSubtle, overflow: 'hidden' }}>
              <Box
                sx={{
                  width: `${(item.count / max) * 100}%`,
                  height: '100%',
                  borderRadius: 3,
                  backgroundColor: index === 0 ? palette.primary : 'rgba(255,255,255,0.35)',
                }}
              />
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

export function GroupColumns({ groups }: { groups: RecapCountGroup[] }) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: { xs: 3, md: 5 }, width: '100%' }}>
      {groups.map((group) => (
        <RankList key={group.label} group={group} />
      ))}
    </Box>
  );
}

// One card per media type: icon, big number, label.
export function TypeCards({
  rows,
}: {
  rows: { key: string; icon: TypeFilter; value: number; label: string; highlight: boolean }[];
}) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 2 }}>
      {rows.map(({ key, icon, value, label, highlight }) => {
        const Icon = TYPE_FILTER_ICONS[icon];
        return (
          <Box
            key={key}
            sx={{
              width: 150,
              px: 2,
              py: 2.25,
              borderRadius: 2,
              textAlign: 'center',
              border: `1px solid ${highlight ? palette.primary : palette.borderSubtle}`,
              backgroundColor: 'rgba(0,0,0,0.25)',
            }}
          >
            <Icon sx={{ color: palette.primary, fontSize: 30, mb: 0.5 }} />
            <Typography sx={{ fontWeight: 800, fontSize: '2rem', lineHeight: 1.1 }}>{value}</Typography>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {label}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}

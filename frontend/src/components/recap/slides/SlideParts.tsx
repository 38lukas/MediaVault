'use client';

import { type ReactNode } from 'react';
import { keyframes } from '@emotion/react';
import { Box, Typography } from '@mui/material';
import { TYPE_FILTER_ICONS } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useT } from '@/i18n';
import { type TypeFilter } from '@/types/media';
import type { RecapCountGroup } from '@/types/profile';
import { groupLabel } from './format';

const NO_MOTION = { '@media (prefers-reduced-motion: reduce)': { animation: 'none' } };

// Only a start keyframe and fill-mode backwards: hidden during the delay, and afterwards the
// element is back on its own styles (hover transforms keep working).
export const rise = keyframes`
  from { opacity: 0; transform: translateY(10px); }
`;
const growUp = keyframes`
  from { transform: scaleY(0); }
`;
const growRight = keyframes`
  from { transform: scaleX(0); }
`;
const hop = keyframes`
  50% { transform: translateY(-4px); }
`;
const snap = keyframes`
  from { opacity: 0; transform: translateY(-16px) scale(0.4); }
  60% { opacity: 1; transform: translateY(3px) scale(1.15); }
`;
const flip = keyframes`
  from { opacity: 0; transform: perspective(600px) rotateY(90deg); }
  to { opacity: 1; transform: perspective(600px) rotateY(0deg); }
`;
const sweep = keyframes`
  from { transform: translateX(-110%); }
`;
const pulse = keyframes`
  50% { filter: brightness(1.5); box-shadow: 0 0 14px ${palette.primary}; }
`;

const STEP_MS = 100;
const MAX_DELAY_MS = 1100; // 1100 + 350 ms: every element is in place 1.45 s after the slide appears
export const staggerDelay = (index: number) => Math.min(index * STEP_MS, MAX_DELAY_MS);
const riseAt = (delayMs: number) => ({ animation: `${rise} 0.35s ease ${delayMs}ms backwards`, ...NO_MOTION });

// Staggered slide entrance: the element with this index fades and rises in after the ones before it.
export const stagger = (index: number) => riseAt(staggerDelay(index));

// Card flip around the vertical axis.
export const flipIn = (delayMs: number) => ({ animation: `${flip} 0.5s ease ${delayMs}ms backwards`, ...NO_MOTION });

// Overlay for a `position: relative` parent: one diagonal light streak crosses it, clipped to clipPath.
export const shineSweep = (delayMs: number, clipPath: string) => ({
  position: 'absolute',
  inset: 0,
  clipPath,
  pointerEvents: 'none',
  '&::after': {
    content: '""',
    position: 'absolute',
    inset: 0,
    background: 'linear-gradient(110deg, transparent 30%, rgba(255,255,255,0.75) 50%, transparent 70%)',
    transform: 'translateX(110%)', // parked outside the clip once the sweep is over
    animation: `${sweep} 0.7s ease ${delayMs}ms backwards`,
    ...NO_MOTION,
  },
});

// Same for parts that don't know their index: each one takes its position among its siblings.
const staggerSiblings = (start: number) => ({
  ...stagger(start),
  ...Object.fromEntries(
    [2, 3, 4, 5, 6].map((n) => [`&:nth-of-type(${n})`, { animationDelay: `${staggerDelay(start + n - 1)}ms` }]),
  ),
});

export function SlideHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: ReactNode; subtitle?: ReactNode }) {
  return (
    <Box sx={{ textAlign: 'center', mb: { xs: 'clamp(8px, 2.2dvh, 24px)', md: 4 }, ...stagger(0) }}>
      <Typography
        variant="overline"
        sx={{ color: palette.primary, fontWeight: 700, letterSpacing: 2, lineHeight: 1.5 }}
      >
        {eyebrow}
      </Typography>
      <Typography
        variant="h4"
        component="h2"
        sx={{ fontWeight: 800, lineHeight: 1.15, fontSize: { xs: 'clamp(1.3rem, 3.3dvh, 1.6rem)', md: '2.2rem' } }}
      >
        {title}
      </Typography>
      {subtitle && (
        <Typography color="textSecondary" sx={{ mt: { xs: 0.5, md: 1 }, fontSize: { xs: '0.875rem', md: '1rem' }, lineHeight: { xs: 1.35, md: 1.5 } }}>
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
    <Box sx={{ textAlign: 'center', minWidth: { xs: 72, sm: 120 }, ...staggerSiblings(1) }}>
      <Typography
        component="p"
        sx={{
          fontWeight: 800,
          color: palette.primary,
          lineHeight: 1,
          fontSize: { xs: 'clamp(1.6rem, 4.6dvh, 2.2rem)', md: '3.6rem' },
        }}
      >
        {value}
      </Typography>
      <Typography color="textSecondary" sx={{ mt: 0.75, fontSize: { xs: '0.875rem', md: '1rem' } }}>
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
        gap: { xs: '1.25rem 1.75rem', md: 6 },
      }}
    >
      {children}
    </Box>
  );
}

// Card with a small caption, used for the secondary facts under a chart. `start` is the stagger
// index of the first card in its row (1 = directly after the heading).
export function FactCard({ caption, children, start = 1 }: { caption: string; children: ReactNode; start?: number }) {
  return (
    <Box
      sx={{
        flex: '1 1 12rem',
        minWidth: 0,
        px: 2,
        py: { xs: 1, md: 1.5 },
        borderRadius: 2,
        border: `1px solid ${palette.borderSubtle}`,
        backgroundColor: 'rgba(0,0,0,0.25)',
        ...staggerSiblings(start),
      }}
    >
      <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mb: 0.25 }}>
        {caption}
      </Typography>
      <Typography sx={{ fontWeight: 700, fontSize: { xs: '0.875rem', md: '1rem' }, lineHeight: { xs: 1.35, md: 1.5 } }}>{children}</Typography>
    </Box>
  );
}

const LABELS_HEIGHT = 44; // value and label of a column with their gaps

// Vertical bars with labels; the highest bar is drawn in the primary color. On entry the bars
// grow left to right (done after at most 1.1 s), then the highest one pulses once.
export function ColumnChart({ bars }: { bars: { label: string; value: number; title: string }[] }) {
  const max = Math.max(0, ...bars.map((bar) => bar.value));
  const step = Math.min(60, 500 / bars.length);
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: { xs: 0.5, sm: 1 }, height: { xs: 'clamp(90px, 16dvh, 180px)', md: 180 }, width: '100%' }}>
      {bars.map((bar, index) => {
        const top = max > 0 && bar.value === max;
        const delay = Math.round(100 + index * step);
        const grow = `${growUp} 0.5s ease ${delay}ms backwards`;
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
            <Typography
              variant="caption"
              sx={{ color: top ? palette.primary : 'text.secondary', fontWeight: 600, lineHeight: '20px', ...riseAt(delay + 250) }}
            >
              {bar.value > 0 ? bar.value : ''}
            </Typography>
            <Box
              sx={{
                width: '100%',
                maxWidth: 36,
                // Share of the room between value and label; the value sits right on top of the bar.
                flex: `0 1 calc((100% - ${LABELS_HEIGHT}px) * ${max === 0 ? 0 : bar.value / max})`,
                minHeight: 3,
                borderRadius: '4px 4px 1px 1px',
                backgroundColor: top ? palette.primary : bar.value > 0 ? 'rgba(255,255,255,0.28)' : palette.borderMuted,
                transformOrigin: 'bottom',
                animation: top ? `${grow}, ${pulse} 0.6s ease ${delay + 500}ms` : grow,
                ...NO_MOTION,
              }}
            />
            <Typography variant="caption" color="textSecondary" sx={{ lineHeight: '16px' }}>
              {bar.label}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}

// Thin horizontal bar that fills from the left on slide entry; with `hop` it bounces once afterwards.
export function FillBar({
  ratio,
  delayMs,
  highlight = false,
  hop: hops = false,
  height = 6,
}: {
  ratio: number;
  delayMs: number;
  highlight?: boolean;
  hop?: boolean;
  height?: number;
}) {
  return (
    <Box
      sx={{
        height,
        borderRadius: 3,
        backgroundColor: palette.borderSubtle,
        overflow: 'hidden',
        ...(hops && { animation: `${hop} 0.4s ease ${delayMs + 600}ms`, ...NO_MOTION }),
      }}
    >
      <Box
        sx={{
          width: `${ratio * 100}%`,
          height: '100%',
          borderRadius: 3,
          backgroundColor: highlight ? palette.primary : 'rgba(255,255,255,0.35)',
          transformOrigin: 'left',
          animation: `${growRight} 0.6s ease ${delayMs}ms backwards`,
          ...NO_MOTION,
        }}
      />
    </Box>
  );
}

// Line from one year to another that draws left to right; the marker year snaps in at the end.
export function YearTimeline({ from, to, marker }: { from: number; to: number; marker: number }) {
  if (from >= to) return null;
  const position = Math.min(1, Math.max(0, (marker - from) / (to - from))) * 100;
  return (
    <Box sx={{ width: '100%', maxWidth: 520, px: 3, mb: { xs: 2, md: 3 } }}>
      <Box sx={{ position: 'relative', height: 44 }}>
        <Box
          sx={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 5,
            height: 3,
            borderRadius: 2,
            backgroundColor: 'rgba(255,255,255,0.35)',
            transformOrigin: 'left',
            animation: `${growRight} 1s ease 100ms backwards`,
            ...NO_MOTION,
          }}
        />
        <Box sx={{ position: 'absolute', left: `${position}%`, bottom: 0, transform: 'translateX(-50%)' }}>
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 0.5,
              animation: `${snap} 0.4s ease 1100ms backwards`,
              ...NO_MOTION,
            }}
          >
            <Typography variant="body2" sx={{ fontWeight: 800, lineHeight: 1, color: palette.primary }}>
              {marker}
            </Typography>
            <Box sx={{ width: 13, height: 13, borderRadius: '50%', backgroundColor: palette.primary }} />
          </Box>
        </Box>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5, color: 'text.secondary', ...stagger(1) }}>
        <Typography variant="caption">{from}</Typography>
        <Typography variant="caption">{to}</Typography>
      </Box>
    </Box>
  );
}

// Ranked top list with horizontal bars, one per name.
// `start` is the stagger index of the heading; the rows follow it.
export function RankList({ group, start = 1 }: { group: RecapCountGroup; start?: number }) {
  const t = useT();
  const max = Math.max(1, ...group.items.map((item) => item.count));
  return (
    <Box sx={{ flex: '1 1 15rem', minWidth: 0, maxWidth: 360 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.25, color: palette.primary, ...stagger(start) }}>
        {groupLabel(t, group.label)}
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 0.75, md: 1 } }}>
        {group.items.map((item, index) => (
          <Box key={item.name} sx={stagger(start + 1 + index)}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mb: 0.4 }}>
              <Typography variant="body2" noWrap sx={{ fontWeight: index === 0 ? 700 : 500 }}>
                {index + 1}. {item.name}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                {item.count}
              </Typography>
            </Box>
            <FillBar
              ratio={item.count / max}
              highlight={index === 0}
              delayMs={Math.min(staggerDelay(start + 1 + index), 900)}
            />
          </Box>
        ))}
      </Box>
    </Box>
  );
}

export function GroupColumns({ groups }: { groups: RecapCountGroup[] }) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: { xs: 2, md: 5 }, width: '100%' }}>
      {groups.map((group, index) => (
        <RankList key={group.label} group={group} start={index + 1} />
      ))}
    </Box>
  );
}

// One card per media type: icon, big number, label. `start` is the stagger index of the first card.
export function TypeCards({
  rows,
  start = 1,
}: {
  rows: { key: string; icon: TypeFilter; value: number; label: string; highlight: boolean }[];
  start?: number;
}) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: { xs: 1.25, md: 1.75 } }}>
      {rows.map(({ key, icon, value, label, highlight }, index) => {
        const Icon = TYPE_FILTER_ICONS[icon];
        return (
          <Box
            key={key}
            sx={{
              // All six types fit in one row on a wide stage.
              width: { xs: 'calc(50% - 5px)', sm: 136 },
              boxSizing: 'border-box',
              px: { xs: 2, sm: 1 },
              py: { xs: 1.25, md: 2.25 },
              borderRadius: 2,
              textAlign: 'center',
              border: `1px solid ${highlight ? palette.primary : palette.borderSubtle}`,
              backgroundColor: 'rgba(0,0,0,0.25)',
              ...stagger(index + start),
            }}
          >
            {/* Phones: icon and number side by side to save height. */}
            <Box sx={{ display: 'flex', flexDirection: { xs: 'row', sm: 'column' }, alignItems: 'center', justifyContent: 'center', gap: { xs: 1, sm: 0 } }}>
              <Icon sx={{ color: palette.primary, fontSize: { xs: 24, md: 30 }, mb: { xs: 0, md: 0.5 } }} />
              <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.45rem', sm: '2rem' }, lineHeight: 1.1 }}>{value}</Typography>
            </Box>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {label}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}

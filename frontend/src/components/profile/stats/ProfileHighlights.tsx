'use client';

import type { ReactNode } from 'react';
import { Box, Tooltip } from '@mui/material';
import {
  EventAvailableOutlinedIcon,
  LocalFireDepartmentOutlinedIcon,
  ScheduleOutlinedIcon,
  WhatshotOutlinedIcon,
} from '@/lib/icons';
import { useLocale, useT } from '@/i18n';
import { palette } from '@/lib/palette';
import type { ProfileHighlights as Highlights } from '@/types/profile';

// One small icon + text chip; accent marks the live streak.
function HighlightChip({ icon, label, title, accent = false }: {
  icon: ReactNode;
  label: string;
  title?: string;
  accent?: boolean;
}) {
  const chip = (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.6,
        height: 28,
        px: 1.25,
        borderRadius: 999,
        border: `1px solid ${accent ? palette.primary : palette.borderSubtle}`,
        backgroundColor: accent
          ? `color-mix(in srgb, ${palette.primary} 12%, transparent)`
          : palette.fieldBg,
        color: accent ? palette.primary : palette.textOnDark,
        fontSize: '0.8125rem',
        fontWeight: 600,
        whiteSpace: 'nowrap',
        '& svg': { fontSize: '1rem', color: accent ? 'inherit' : 'text.secondary' },
      }}
    >
      {icon}
      {label}
    </Box>
  );
  return title ? <Tooltip title={title}>{chip}</Tooltip> : chip;
}

const CONSUMED_TYPES = [
  { key: 'game', label: 'profile.hours.games' },
  { key: 'movie', label: 'profile.hours.movies' },
  { key: 'series', label: 'profile.hours.series' },
  { key: 'anime', label: 'profile.hours.anime' },
] as const;

// Headline numbers under the profile name: joined, streaks, hours consumed (all timed media types).
export function ProfileHighlights({ highlights }: { highlights: Highlights }) {
  const t = useT();
  const locale = useLocale();
  const { joined_date, current_streak, longest_streak, consumed } = highlights;
  const hours = Math.round(consumed.total / 60);
  // Per-type breakdown for the tooltip, e.g. "Games: 120 h · Movies: 45 h".
  const breakdown = CONSUMED_TYPES.filter(({ key }) => consumed[key] >= 60)
    .map(({ key, label }) =>
      t(label, { count: Math.round(consumed[key] / 60).toLocaleString(locale) }),
    )
    .join(' · ');

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 0.75 }}>
      {joined_date && (
        <HighlightChip
          icon={<EventAvailableOutlinedIcon />}
          label={t('profile.joined', {
            date: new Date(`${joined_date}T00:00:00Z`).toLocaleDateString(locale, {
              month: 'short',
              year: 'numeric',
              timeZone: 'UTC',
            }),
          })}
        />
      )}
      {current_streak > 0 && (
        <HighlightChip
          accent
          icon={<LocalFireDepartmentOutlinedIcon />}
          label={t('profile.currentStreak', { count: current_streak })}
        />
      )}
      {longest_streak > 1 && (
        <HighlightChip
          icon={<WhatshotOutlinedIcon />}
          label={t('profile.longestStreak', { count: longest_streak })}
        />
      )}
      {hours > 0 && (
        <HighlightChip
          icon={<ScheduleOutlinedIcon />}
          label={t('profile.hoursConsumed', { count: hours.toLocaleString(locale) })}
          title={breakdown || undefined}
        />
      )}
    </Box>
  );
}

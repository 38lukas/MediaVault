'use client';

import type { ReactNode } from 'react';
import { Box, Skeleton, Tooltip, Typography } from '@mui/material';
import {
  EventAvailableOutlinedIcon,
  LocalFireDepartmentOutlinedIcon,
  PaymentsOutlinedIcon,
  ScheduleOutlinedIcon,
  WhatshotOutlinedIcon,
} from '@/lib/icons';
import { useLocale, useT } from '@/i18n';
import { palette } from '@/lib/palette';
import { useGetLibraryValueQuery, useGetUserSettingsQuery } from '@/redux/api';
import { useAppSelector } from '@/redux/hooks';
import type { ProfileHighlights as Highlights } from '@/types/profile';

// One key figure: value over a small label; accent marks the live streak.
function Figure({ icon, value, label, title, accent = false }: {
  icon: ReactNode;
  value: ReactNode;
  label: string;
  title?: string;
  accent?: boolean;
}) {
  const figure = (
    <Box sx={{ pl: { xs: 1.5, lg: 2.5 }, borderLeft: `2px solid ${accent ? palette.primary : palette.borderStrong}`, whiteSpace: 'nowrap' }}>
      <Typography
        sx={{
          fontSize: { xs: '1.05rem', md: '1.25rem' },
          fontWeight: 700,
          lineHeight: 1.3,
          color: accent ? palette.primary : palette.textOnDark,
        }}
      >
        {value}
      </Typography>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.5,
          color: 'text.secondary',
          fontSize: '0.8125rem',
          '& svg': { fontSize: '1rem' },
        }}
      >
        {icon}
        {label}
      </Box>
    </Box>
  );
  return title ? <Tooltip title={title}>{figure}</Tooltip> : figure;
}

const CONSUMED_TYPES = [
  { key: 'game', label: 'profile.hours.games' },
  { key: 'movie', label: 'profile.hours.movies' },
  { key: 'series', label: 'profile.hours.series' },
  { key: 'anime', label: 'profile.hours.anime' },
  { key: 'book', label: 'profile.hours.books' },
] as const;

// Headline numbers beside the profile name: joined, streaks, hours consumed (all timed media types), and what the games are worth.
export function ProfileHighlights({ highlights }: { highlights: Highlights }) {
  const t = useT();
  const locale = useLocale();
  const { joined_date, current_streak, longest_streak, consumed } = highlights;
  const hours = Math.round(consumed.total / 60);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const { data: settings } = useGetUserSettingsQuery();
  // What a friend hides is not asked for, so no placeholder flashes up; the owner always sees it.
  const worthHidden = viewingAs != null && (!settings || settings.hidden_from_others?.includes('library_value'));
  const { data: worth, isLoading: worthLoading } = useGetLibraryValueQuery(undefined, { skip: worthHidden });
  // Per-type breakdown for the tooltip, e.g. "Games: 120 h · Movies: 45 h".
  const breakdown = CONSUMED_TYPES.filter(({ key }) => consumed[key] >= 60)
    .map(({ key, label }) =>
      t(label, { count: Math.round(consumed[key] / 60).toLocaleString(locale) }),
    )
    .join(' · ');

  return (
    <Box
      sx={{
        display: 'grid',
        // Two by two; one row spread over the free width once there is room.
        gridTemplateColumns: { xs: 'repeat(2, auto)', md: 'repeat(2, minmax(0, 1fr))', lg: 'none' },
        gridAutoColumns: { lg: 'minmax(0, 1fr)' },
        gridAutoFlow: { lg: 'column' },
        justifyContent: { xs: 'center', sm: 'start', md: 'stretch' },
        columnGap: { xs: 3, lg: 2 },
        rowGap: 2,
      }}
    >
      {joined_date && (
        <Figure
          icon={<EventAvailableOutlinedIcon />}
          value={new Date(`${joined_date}T00:00:00Z`).toLocaleDateString(locale, {
            month: 'short',
            year: 'numeric',
            timeZone: 'UTC',
          })}
          label={t('profile.joined')}
        />
      )}
      {current_streak > 0 && (
        <Figure
          accent
          icon={<LocalFireDepartmentOutlinedIcon />}
          value={t('profile.days', { count: current_streak })}
          label={t('profile.currentStreak')}
        />
      )}
      {longest_streak > 1 && (
        <Figure
          icon={<WhatshotOutlinedIcon />}
          value={t('profile.days', { count: longest_streak })}
          label={t('profile.longestStreak')}
        />
      )}
      {hours > 0 && (
        <Figure
          icon={<ScheduleOutlinedIcon />}
          value={t('profile.hours', { count: hours.toLocaleString(locale) })}
          label={t('profile.hoursConsumed')}
          title={breakdown || undefined}
        />
      )}
      {/* New prices take seconds the first time; the placeholder keeps the other figures in place. */}
      {(worthLoading || (worth && worth.cents > 0)) && (
        <Figure
          icon={<PaymentsOutlinedIcon />}
          value={
            worth ? (
              (worth.cents / 100).toLocaleString(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
            ) : (
              <Skeleton width={72} />
            )
          }
          label={t('profile.libraryValue')}
          title={worth && t('profile.libraryValueHint', { priced: worth.priced, games: worth.games })}
        />
      )}
    </Box>
  );
}

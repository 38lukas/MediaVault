'use client';

import { memo, useMemo } from 'react';
import { FavoriteIcon } from '@/lib/icons';
import { Box, ButtonBase, Typography } from '@mui/material';
import { EmptyState } from '@/components/common/EmptyState';
import { LazyMount } from '@/components/common/LazyMount';
import { StarRating } from '@/components/common/StarRating';
import { useLocale, useT, type TFunction } from '@/i18n';
import { useIsMobile } from '@/lib/useIsMobile';
import { useOwnRatingsHidden } from '@/lib/useRatingFormat';
import { palette } from '@/lib/palette';
import { visuallyHidden } from '@/lib/theme';
import { formatDuration, formatDurationShort } from '@/utils/duration';
import { countsAsFinished, isGameType, mediaDisplayTitle, type MediaItem } from '@/types/media';

// Rows are built in blocks of this size, each one once it comes near the screen.
const BLOCK = 30;
// Every row has the same height, so the blocks that are not built yet can hold their place exactly.
const ROW_HEIGHT = { xs: 80, md: 70 };

interface ActivityLogListProps {
  items: MediaItem[];
  onItemClick: (item: MediaItem) => void;
}

interface ActivityRow {
  item: MediaItem;
  dateKey: string;
  day: number;
  sameDay: boolean; // Same day as the row above, which already shows the number.
  label: string;
}

interface ActivityMonth {
  key: string;
  label: string;
  rows: ActivityRow[];
}

function dateKeyOf(value: string | null | undefined): string | null {
  if (!value) return null;
  const key = value.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(key) ? key : null;
}

function lastLoggedDay(item: MediaItem): string | null {
  let latest: string | null = null;
  const consider = (key: string | null) => {
    if (key && (latest == null || key > latest)) latest = key;
  };
  for (const raw of item.played_dates ?? []) consider(dateKeyOf(raw));
  consider(dateKeyOf(item.started_at));
  consider(dateKeyOf(item.finished_at));
  return latest;
}

function replayWord(t: TFunction, mediaType: string): string {
  if (isGameType(mediaType)) return t('activity.replayed');
  return mediaType === 'Book' ? t('activity.reread') : t('activity.rewatched');
}

function simpleLogWord(t: TFunction, mediaType: string): string {
  if (isGameType(mediaType)) return t('activity.played');
  return mediaType === 'Book' ? t('activity.read') : t('activity.watched');
}

function logLabel(t: TFunction, item: MediaItem, day: string): string {
  const parts: string[] = [];
  if (dateKeyOf(item.started_at) === day) parts.push(t('activity.started'));
  if (countsAsFinished(item.status) && dateKeyOf(item.finished_at) === day) parts.push(t('activity.finished'));
  if ((item.rewatch_dates ?? []).some((raw) => dateKeyOf(raw) === day)) {
    parts.push(replayWord(t, item.media_type));
  }
  return parts.length > 0 ? parts.join(' · ') : simpleLogWord(t, item.media_type);
}

function monthLabel(monthKey: string, locale: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleString(locale, {
    month: 'long',
    year: 'numeric',
  });
}

function groupByMonth(items: MediaItem[], t: TFunction, locale: string): ActivityMonth[] {
  const rows: ActivityRow[] = [];
  for (const item of items) {
    const dateKey = lastLoggedDay(item);
    if (!dateKey) continue;
    rows.push({
      item,
      dateKey,
      day: Number(dateKey.slice(8, 10)),
      sameDay: false,
      label: logLabel(t, item, dateKey),
    });
  }
  rows.sort(
    (a, b) =>
      b.dateKey.localeCompare(a.dateKey) ||
      mediaDisplayTitle(a.item).localeCompare(mediaDisplayTitle(b.item)),
  );

  const months: ActivityMonth[] = [];
  for (const [index, row] of rows.entries()) {
    row.sameDay = rows[index - 1]?.dateKey === row.dateKey;
    const key = row.dateKey.slice(0, 7);
    const current = months[months.length - 1];
    if (current?.key === key) current.rows.push(row);
    else months.push({ key, label: monthLabel(key, locale), rows: [row] });
  }
  return months;
}

const ActivityLogRow = memo(function ActivityLogRow({
  row: { item, day, sameDay, label },
  isMobile,
  onClick,
}: {
  row: ActivityRow;
  isMobile: boolean;
  onClick: (item: MediaItem) => void;
}) {
  const t = useT();
  const ratingsHidden = useOwnRatingsHidden();
  const title = mediaDisplayTitle(item);
  const game = isGameType(item.media_type);
  return (
    <ButtonBase
      component="div"
      disableRipple
      onClick={() => onClick(item)}
      sx={{
        display: 'grid',
        // Phones: day, cover, then title with the meta line (status, platform, playtime) below it.
        gridTemplateColumns: {
          xs: '28px 36px minmax(0, 1fr)',
          md: '28px 36px minmax(0, 1fr) 13rem 8.5rem 18rem',
        },
        columnGap: { xs: 1.5, sm: 2 },
        height: ROW_HEIGHT,
        alignContent: 'center',
        alignItems: 'center',
        width: '100%',
        px: 0.5,
        borderBottom: `1px solid ${palette.borderMuted}`,
        '&:hover': { backgroundColor: palette.selectedBg },
        '&.Mui-focusVisible': { outline: `2px solid ${palette.primary}`, outlineOffset: -2 },
      }}
    >
      <Box
        sx={{
          gridRow: { xs: '1 / span 2', md: 'auto' },
          textAlign: 'right',
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          color: 'text.secondary',
        }}
      >
        <Box component="span" sx={sameDay ? visuallyHidden : undefined}>
          {day}
        </Box>
      </Box>
      <Box
        sx={{
          gridRow: { xs: '1 / span 2', md: 'auto' },
          width: 36,
          height: 54,
          borderRadius: 0.75,
          overflow: 'hidden',
          backgroundColor: palette.paper,
        }}
      >
        {item.poster_path ? (
          <Box
            component="img"
            loading="lazy"
            src={item.poster_path}
            alt=""
            draggable={false}
            sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <Box
            aria-hidden
            sx={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
            }}
          >
            {title.slice(0, 1)}
          </Box>
        )}
      </Box>
      <Box sx={{ minWidth: 0, alignSelf: { xs: 'end', md: 'center' } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          <Typography noWrap sx={{ fontWeight: 600, lineHeight: 1.3, minWidth: 0 }}>
            {title}
          </Typography>
          {item.is_favorite && (
            <FavoriteIcon titleAccess={t('activity.favorite')} sx={{ fontSize: '1rem', color: palette.primary }} />
          )}
        </Box>
        {item.rating != null && !ratingsHidden && (
          <Box sx={{ mt: 0.25, height: 20, display: 'flex', alignItems: 'center' }}>
            <StarRating value={item.rating} readOnly size="small" />
          </Box>
        )}
      </Box>
      {/* Phones: one meta line under the title; from md the three values are grid columns. */}
      <Box
        sx={{
          gridColumn: { xs: 3, md: 'auto' },
          alignSelf: 'start',
          display: { xs: 'flex', md: 'contents' },
          // One line: a long platform name is cut before the playtime wraps.
          alignItems: 'baseline',
          columnGap: 1.25,
          minWidth: 0,
        }}
      >
        <Typography
          variant="body2"
          noWrap
          color="textSecondary"
          sx={{ pl: { md: 1 }, order: { xs: 1, md: 0 }, '&:empty': { display: { xs: 'none', md: 'block' } } }}
        >
          {/* IGDB's full name does not fit next to the playtime on phones. */}
          {game && (isMobile ? item.platform_played_on?.replace(' (Microsoft Windows)', '') : item.platform_played_on)}
        </Typography>
        <Typography
          variant="body2"
          noWrap
          color="textSecondary"
          sx={{ flexShrink: 0, order: { xs: 2, md: 0 }, '&:empty': { display: { xs: 'none', md: 'block' } } }}
        >
          {game && item.playtime != null && (isMobile ? formatDurationShort(item.playtime) : formatDuration(t, item.playtime))}
        </Typography>
        <Typography
          noWrap
          sx={{ textAlign: { md: 'right' }, flexShrink: 0, fontWeight: 600, fontSize: '0.875rem', color: palette.primary }}
        >
          {label}
        </Typography>
      </Box>
    </ButtonBase>
  );
});

// Full activity history: one row per title, grouped by the month it was last logged.
export function ActivityLogList({ items, onItemClick }: ActivityLogListProps) {
  const t = useT();
  const isMobile = useIsMobile();
  const locale = useLocale();
  const months = useMemo(() => groupByMonth(items, t, locale), [items, t, locale]);

  if (months.length === 0) return <EmptyState title={t('activity.empty')} />;

  const firstRow = months[0].rows[0];
  return (
    <Box>
      {months.map((month, index) => (
        <Box key={month.key} sx={{ mt: index === 0 ? 0 : 2.5 }}>
          <Typography
            variant="subtitle2"
            component="h2"
            sx={{ fontWeight: 700, letterSpacing: 0.3, mb: 0.5 }}
          >
            {month.label}
          </Typography>
          {blocksOf(month.rows).map((rows) => (
            <LazyMount
              key={rows[0].item.id}
              eager={rows[0] === firstRow}
              height={{ xs: rows.length * ROW_HEIGHT.xs, md: rows.length * ROW_HEIGHT.md }}
            >
              {rows.map((row) => (
                <ActivityLogRow key={row.item.id} row={row} isMobile={isMobile} onClick={onItemClick} />
              ))}
            </LazyMount>
          ))}
        </Box>
      ))}
    </Box>
  );
}

function blocksOf(rows: ActivityRow[]): ActivityRow[][] {
  return Array.from({ length: Math.ceil(rows.length / BLOCK) }, (_, i) => rows.slice(i * BLOCK, (i + 1) * BLOCK));
}

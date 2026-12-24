'use client';

import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Box, Tooltip, Typography } from '@mui/material';
import StarIcon from '@mui/icons-material/Star';
import { StarRating } from '@/components/common/StarRating';
import { useT } from '@/i18n';
import { ratingWord } from '@/i18n/labels';
import { palette } from '@/lib/palette';
import { useAppDispatch } from '@/redux/hooks';
import { showOnlyRating, showOnlyUnrated } from '@/redux/slices/libraryUiSlice';
import type { RatingBucket } from '@/types/profile';
import { useRatingFormat } from '@/lib/useRatingFormat';
import { averageStars, toStars } from '@/utils/rating';

interface RatingDistributionChartProps {
  distribution: RatingBucket[];
  unratedCount: number;
}

function RatingBar({
  count,
  maxCount,
  clickable,
  ariaLabel,
  tooltip,
  onActivate,
  barColor,
}: {
  count: number;
  maxCount: number;
  clickable: boolean;
  ariaLabel: string;
  tooltip: ReactNode;
  onActivate: () => void;
  barColor: string;
}) {
  const heightPct = maxCount === 0 ? 0 : (count / maxCount) * 100;

  return (
    <Tooltip
      arrow
      describeChild
      placement="top"
      enterDelay={80}
      title={tooltip}
      slotProps={{
        tooltip: {
          sx: {
            backgroundColor: palette.surfaceElevated,
            border: `1px solid ${palette.border}`,
            boxShadow: palette.shadowFloating,
            maxWidth: 'none',
          },
        },
        arrow: {
          sx: {
            color: palette.surfaceElevated,
            '&::before': {
              border: `1px solid ${palette.border}`,
              backgroundColor: palette.surfaceElevated,
              boxSizing: 'border-box',
            },
          },
        },
      }}
    >
      <Box
        {...(clickable && {
          role: 'button',
          tabIndex: 0,
          'aria-label': ariaLabel,
          onClick: onActivate,
          onKeyDown: (event: KeyboardEvent) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            onActivate();
          },
        })}
        sx={{
          flex: '1 1 0',
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-end',
          height: '100%',
          cursor: clickable ? 'pointer' : 'default',
          outline: 'none',
          '&:hover .rating-bar, &:focus-visible .rating-bar': clickable
            ? {
                filter: 'brightness(1.15)',
                transform: 'scaleX(1.2) scaleY(1.04)',
              }
            : undefined,
        }}
      >
        <Box
          className="rating-bar"
          sx={{
            width: '70%',
            maxWidth: 72,
            height: `${heightPct}%`,
            minHeight: count > 0 ? 6 : 2,
            borderRadius: '3px 3px 1px 1px',
            backgroundColor: count > 0 ? barColor : palette.borderStrong,
            // Sets the bars off from bright animated backgrounds.
            boxShadow: '0 1px 10px rgba(0,0,0,0.4)',
            transformOrigin: 'bottom center',
            transition: 'height 0.2s ease, filter 0.15s ease, transform 0.15s ease',
          }}
        />
      </Box>
    </Tooltip>
  );
}

// Interactive bar chart of rating distribution (DB ratings 1–10).
export function RatingDistributionChart({
  distribution,
  unratedCount,
}: RatingDistributionChartProps) {
  const t = useT();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [showUnrated, setShowUnrated] = useState(false);

  const openLibraryForRating = (rating: number) => {
    dispatch(showOnlyRating(rating));
    router.push('/library');
  };

  const openLibraryForUnrated = () => {
    dispatch(showOnlyUnrated());
    router.push('/library');
  };

  const ratedMax = Math.max(0, ...distribution.map((bucket) => bucket.count));
  const hasRated = ratedMax > 0;
  const hasUnrated = unratedCount > 0;

  const average = averageStars(distribution);
  const ratingFormat = useRatingFormat();
  const averageText = average == null ? undefined : ratingFormat.number(average * 2, { least: 1 });

  const maxCount = Math.max(ratedMax, showUnrated ? unratedCount : 0);

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          // Same height as the achievements heading beside it.
          minHeight: 36,
          mb: 1.5,
        }}
      >
        <Typography variant="subtitle2" component="h2" sx={{ fontWeight: 700, letterSpacing: 0.4 }}>
          {t('ratingChart.title')}
        </Typography>
        {averageText && (
          <Tooltip title={t('profile.averageRating', { value: averageText })}>
            <Box
              role="img"
              aria-label={t('profile.averageRating', { value: averageText })}
              sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25, color: palette.primary, fontSize: '0.8125rem', fontWeight: 700 }}
            >
              <StarIcon sx={{ fontSize: '1rem' }} />
              {averageText}
            </Box>
          </Tooltip>
        )}
        {hasUnrated && (
          <Typography
            component="button"
            type="button"
            variant="caption"
            onClick={() => setShowUnrated((visible) => !visible)}
            sx={{
              p: 0,
              ml: 'auto',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              color: 'text.secondary',
              font: 'inherit',
              fontSize: '0.75rem',
              minHeight: { xs: 40, sm: 'auto' },
              display: 'inline-flex',
              alignItems: 'center',
              '&:hover': { color: 'text.primary' },
            }}
          >
            {showUnrated ? t('ratingChart.hideUnrated') : t('ratingChart.showUnrated')}
          </Typography>
        )}
      </Box>

      <Box
        sx={{
          position: 'relative',
          display: 'flex',
          alignItems: 'flex-end',
          gap: '2px',
          // Bars fill 70% of their column; this lines the outer ones up with the heading.
          mx: '-1.5%',
          height: { xs: 160, md: 134 }, // md: ends level with two rows of achievements
        }}
      >
        {!hasRated && !showUnrated && (
          <Typography
            variant="body2"
            color="textSecondary"
            sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}
          >
            {t('ratingChart.empty')}
          </Typography>
        )}
        {showUnrated && hasUnrated && (
          <RatingBar
            count={unratedCount}
            maxCount={maxCount}
            clickable={unratedCount > 0}
            ariaLabel={t('ratingChart.openUnrated', { count: unratedCount })}
            tooltip={
              <Typography variant="caption" sx={{ color: palette.textOnDark, lineHeight: 1.2 }}>
                {unratedCount} · {t('rating.unrated')}
              </Typography>
            }
            onActivate={openLibraryForUnrated}
            barColor="rgba(255,255,255,0.45)"
          />
        )}

        {distribution.map((bucket) => {
          const stars = toStars(bucket.rating) ?? 0;
          const label = ratingWord(t, stars) ?? ratingFormat.label(bucket.rating);

          return (
            <RatingBar
              key={bucket.rating}
              count={bucket.count}
              maxCount={maxCount}
              clickable={bucket.count > 0}
              ariaLabel={t('ratingChart.openRating', { count: bucket.count, rating: ratingFormat.label(bucket.rating) })}
              tooltip={
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5, py: 0.25, px: 0.5 }}>
                  <StarRating value={bucket.rating} readOnly size="small" />
                  <Typography variant="caption" sx={{ color: palette.textOnDark, lineHeight: 1.2 }}>
                    {bucket.count} · {label}
                  </Typography>
                </Box>
              }
              onActivate={() => openLibraryForRating(bucket.rating)}
              barColor={palette.primary}
            />
          );
        })}
      </Box>
    </Box>
  );
}

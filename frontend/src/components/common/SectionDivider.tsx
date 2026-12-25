'use client';

import type { ReactNode } from 'react';
import { ExpandMoreIcon } from '@/lib/icons';
import { Box, ButtonBase, Typography } from '@mui/material';
import { StarRating } from '@/components/common/StarRating';
import { useRatingDisplay } from '@/lib/useRatingFormat';
import { useT } from '@/i18n';
import { statusLabel } from '@/i18n/labels';
import { palette } from '@/lib/palette';
import { getStatusColor } from '@/utils/mediaStatus';

interface SectionDividerProps {
  label: string;
  // The title of the page itself (once per page); everything else is a section of it.
  level?: 'page' | 'section';
  rating?: number | null;
  // Count shown as a small chip right after the label (a number, or text like "3/10").
  count?: number | string;
  statusStyle?: boolean;
  collapsed?: boolean;
  onLabelClick?: () => void;
  startAction?: ReactNode;
  endAction?: ReactNode;
}

// Section title row: accent bar, label (or rating stars / status pill) and a fading rule; optional start/end actions.
// With statusStyle, label is a status value: it is shown translated, with a dot in its color.
// With onLabelClick the whole row is a quiet button that folds its section (Unfold), with the arrow beside the label.
export function SectionDivider({
  label,
  level = 'section',
  rating,
  count,
  statusStyle = false,
  collapsed = false,
  onLabelClick,
  startAction,
  endAction,
}: SectionDividerProps) {
  const t = useT();
  const colors = statusStyle ? getStatusColor(label) : null;
  // A rarity shows its own name.
  const named = useRatingDisplay() === 'rarity' && rating != null;
  const text = named ? null : statusStyle ? statusLabel(t, label) : label;

  if (onLabelClick) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box component="h2" sx={{ flex: 1, minWidth: 0, m: 0, font: 'inherit' }}>
          <ButtonBase
            onClick={onLabelClick}
            aria-expanded={!collapsed}
            disableRipple
            sx={{
              display: 'flex',
              width: '100%',
              justifyContent: 'flex-start',
              gap: 1.25,
              minHeight: 40,
              borderRadius: 1.5,
              fontFamily: 'inherit',
              // Closed sections step back, open ones are a bit brighter.
              color: collapsed ? 'text.secondary' : `color-mix(in srgb, ${palette.textOnDark} 84%, transparent)`,
              transition: 'color 200ms',
              '&:hover': { color: palette.textOnDark },
              '&:hover .section-arrow, &.Mui-focusVisible .section-arrow': { backgroundColor: palette.selectedBg },
              '&:active .section-arrow': { transform: 'scale(0.85)' },
              '&.Mui-focusVisible': { outline: `2px solid ${palette.primary}`, outlineOffset: 2 },
            }}
          >
            {colors && (
              <Box
                aria-hidden
                sx={{
                  width: 9,
                  height: 9,
                  flexShrink: 0,
                  borderRadius: '50%',
                  backgroundColor: colors.color,
                  opacity: collapsed ? 0.55 : 1,
                  boxShadow: `0 0 ${collapsed ? 0 : 10}px ${colors.color}`,
                  transition: 'opacity 200ms, box-shadow 200ms',
                }}
              />
            )}
            {rating != null && <StarRating value={rating} readOnly size="small" />}
            <Typography component="span" noWrap sx={{ fontSize: '1rem', fontWeight: 600, minWidth: 0 }}>
              {text}
            </Typography>
            {count != null && (
              <Typography
                component="span"
                sx={{ fontSize: '0.875rem', color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}
              >
                {count}
              </Typography>
            )}
            {/* Right beside the label, where the click happens. */}
            <Box
              className="section-arrow"
              sx={{
                display: 'grid',
                placeItems: 'center',
                width: 26,
                height: 26,
                ml: -0.5,
                flexShrink: 0,
                borderRadius: '50%',
                transition: 'background-color 150ms, transform 100ms',
              }}
            >
              <ExpandMoreIcon
                sx={{
                  fontSize: '1.25rem',
                  transform: collapsed ? 'rotate(-90deg)' : 'none',
                  transition: 'transform 260ms cubic-bezier(0.2, 0, 0, 1)',
                }}
              />
            </Box>
            <Box sx={{ flex: 1, height: '1px', backgroundColor: palette.borderSubtle }} />
          </ButtonBase>
        </Box>
        {endAction}
      </Box>
    );
  }

  return (
    // Fixed row height so a divider with an end action (button, pill) sits exactly like a plain one.
    <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 1.5 }, minHeight: 32, mb: 2, mt: 1 }}>
      {startAction}
      <Box
        aria-hidden
        sx={{
          width: 3,
          height: level === 'page' ? '1.375em' : '1.1em',
          borderRadius: 2,
          backgroundColor: colors?.color ?? palette.primary,
          flexShrink: 0,
        }}
      />
      {rating != null && <StarRating value={rating} readOnly size="small" />}
      <Typography
        component={level === 'page' ? 'h1' : 'h2'}
        variant="subtitle2"
        sx={{
          fontWeight: 700,
          fontSize: level === 'page' ? '1.25rem' : '0.95rem',
          letterSpacing: 0.3,
          whiteSpace: 'nowrap',
          minWidth: 0,
          color: colors?.color ?? 'inherit',
        }}
      >
        {text}
      </Typography>
      {count != null && (
        <Box
          component="span"
          sx={{
            px: 0.9,
            py: 0.15,
            borderRadius: 999,
            border: `1px solid ${palette.borderSubtle}`,
            backgroundColor: palette.fieldBg,
            color: 'text.secondary',
            fontSize: '0.75rem',
            fontWeight: 600,
            lineHeight: 1.5,
          }}
        >
          {count}
        </Box>
      )}
      <Box
        sx={{
          flex: 1,
          height: '1px',
          background: `linear-gradient(to right, ${palette.borderStrong}, transparent)`,
        }}
      />
      {endAction}
    </Box>
  );
}

'use client';

import type { ReactNode } from 'react';
import { ExpandMoreIcon } from '@/lib/icons';
import { Box, ButtonBase, Typography } from '@mui/material';
import { StarRating } from '@/components/common/StarRating';
import { useT } from '@/i18n';
import { statusLabel } from '@/i18n/labels';
import { palette } from '@/lib/palette';
import { getStatusColor } from '@/utils/mediaStatus';

interface SectionDividerProps {
  label: string;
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
// With onLabelClick the whole row is a quiet button that folds its section, with the arrow at the end.
export function SectionDivider({
  label,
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
  const text = statusStyle ? statusLabel(t, label) : label;

  if (onLabelClick) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: collapsed ? 0 : 1.5 }}>
        <ButtonBase
          onClick={onLabelClick}
          aria-expanded={!collapsed}
          disableRipple
          sx={{
            display: 'flex',
            flex: 1,
            minWidth: 0,
            justifyContent: 'flex-start',
            gap: 1.25,
            minHeight: 40,
            borderRadius: 1.5,
            fontFamily: 'inherit',
            '&:hover .section-arrow, &.Mui-focusVisible .section-arrow': {
              color: palette.textOnDark,
              backgroundColor: palette.selectedBg,
            },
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
                boxShadow: `0 0 10px ${colors.color}`,
              }}
            />
          )}
          {rating != null && <StarRating value={rating} readOnly size="small" />}
          <Typography component="span" noWrap sx={{ fontSize: '1.0625rem', fontWeight: 700, minWidth: 0 }}>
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
          <Box sx={{ flex: 1, height: '1px', ml: 0.5, backgroundColor: palette.borderSubtle }} />
          <Box
            className="section-arrow"
            sx={{
              display: 'grid',
              placeItems: 'center',
              width: 28,
              height: 28,
              flexShrink: 0,
              borderRadius: '50%',
              color: 'text.secondary',
              transition: 'background-color 150ms, color 150ms',
            }}
          >
            <ExpandMoreIcon
              sx={{
                fontSize: '1.25rem',
                transform: collapsed ? 'rotate(-90deg)' : 'none',
                transition: 'transform 0.15s ease',
              }}
            />
          </Box>
        </ButtonBase>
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
          height: '1.1em',
          borderRadius: 2,
          backgroundColor: colors?.color ?? palette.primary,
          flexShrink: 0,
        }}
      />
      {rating != null && <StarRating value={rating} readOnly size="small" />}
      <Typography
        component="span"
        variant="subtitle2"
        sx={{
          fontWeight: 700,
          fontSize: '0.95rem',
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

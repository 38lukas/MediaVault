'use client';

import type { ReactNode } from 'react';
import { ExpandMoreIcon } from '@/lib/icons';
import { Box, Typography } from '@mui/material';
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
// With statusStyle, label is a status value: it colors the accent bar and is shown translated.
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
  const clickable = onLabelClick != null;

  const labelBody = (
    <>
      {clickable && (
        <ExpandMoreIcon
          sx={{
            fontSize: '1.15rem',
            transform: collapsed ? 'rotate(-90deg)' : 'none',
            transition: 'transform 0.15s ease',
          }}
        />
      )}
      {statusStyle ? statusLabel(t, label) : label}
    </>
  );

  return (
    // Fixed row height so a divider with an end action (button, pill) sits exactly like a plain one.
    <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 1.5 }, minHeight: 32, mb: collapsed ? 0 : 2, mt: 1 }}>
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
        component={clickable ? 'button' : 'span'}
        variant="subtitle2"
        type={clickable ? 'button' : undefined}
        aria-expanded={clickable ? !collapsed : undefined}
        onClick={onLabelClick}
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 0.25,
          fontWeight: 700,
          fontSize: '0.95rem',
          letterSpacing: 0.3,
          whiteSpace: 'nowrap',
          minWidth: 0,
          fontFamily: 'inherit',
          color: colors?.color ?? 'inherit',
          // Keyboard focus ring only; a mouse click shouldn't leave an outline.
          '&:focus:not(:focus-visible)': { outline: 'none' },
          background: 'none',
          border: 'none',
          p: 0,
          // Phone tap target of 40px without growing the row.
          ...(clickable && { minHeight: { xs: 40, sm: 'auto' }, my: { xs: '-4px', sm: 0 } }),
          cursor: clickable ? 'pointer' : 'default',
        }}
      >
        {labelBody}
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

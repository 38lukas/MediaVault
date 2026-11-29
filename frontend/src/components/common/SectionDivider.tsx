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
  statusStyle?: boolean;
  collapsed?: boolean;
  onLabelClick?: () => void;
  startAction?: ReactNode;
  endAction?: ReactNode;
}

// Section title row: accent bar, label (or rating stars / status pill) and a fading rule; optional start/end actions.
// With statusStyle, label is a status value: it picks the colors and is shown translated.
export function SectionDivider({
  label,
  rating,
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
            fontSize: colors ? '1rem' : '1.15rem',
            transform: collapsed ? 'rotate(-90deg)' : 'none',
            transition: 'transform 0.15s ease',
          }}
        />
      )}
      {statusStyle ? statusLabel(t, label) : label}
    </>
  );

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: collapsed ? 0 : 2, mt: 1 }}>
      {startAction}
      {!colors && rating == null && (
        <Box
          aria-hidden
          sx={{ width: 3, height: '1.1em', borderRadius: 2, backgroundColor: palette.primary, flexShrink: 0 }}
        />
      )}
      {rating != null && <StarRating value={rating} readOnly size="small" />}
      {colors ? (
        <Box
          component={clickable ? 'button' : 'div'}
          type={clickable ? 'button' : undefined}
          aria-expanded={clickable ? !collapsed : undefined}
          onClick={onLabelClick}
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.25,
            py: 0.55,
            px: 1.25,
            borderRadius: 999, // Same round pill as the status pills in selects.
            backgroundColor: colors.bg,
            border: `1px solid ${colors.border}`,
            color: colors.color,
            fontWeight: 700,
            fontSize: '0.75rem',
            fontFamily: 'inherit',
            letterSpacing: '0.02em',
            textTransform: 'capitalize',
            lineHeight: 1.2,
            whiteSpace: 'nowrap',
            cursor: clickable ? 'pointer' : 'default',
          }}
        >
          {labelBody}
        </Box>
      ) : (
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
            fontFamily: 'inherit',
            color: 'inherit',
            background: 'none',
            border: 'none',
            p: 0,
            cursor: clickable ? 'pointer' : 'default',
          }}
        >
          {labelBody}
        </Typography>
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

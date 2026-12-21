'use client';

import { type ElementType, type ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { palette } from '@/lib/palette';

export function Card({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: ElementType;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <Box
      sx={{
        borderRadius: 2,
        border: `1px solid ${palette.border}`,
        backgroundColor: palette.surfaceElevated,
        overflow: 'hidden',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: { xs: 1.5, sm: 2.5 }, py: 2, borderBottom: `1px solid ${palette.borderSubtle}` }}>
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 1.5,
            display: 'grid',
            placeItems: 'center',
            color: palette.primary,
            backgroundColor: `color-mix(in srgb, ${palette.primary} 14%, transparent)`,
          }}
        >
          <Icon sx={{ fontSize: 20 }} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {subtitle}
            </Typography>
          )}
        </Box>
      </Box>
      <Box sx={{ px: { xs: 1.5, sm: 2.5 }, py: 2 }}>{children}</Box>
    </Box>
  );
}

export function SettingRow({
  title,
  hint,
  control,
  highlight,
}: {
  title: string;
  hint: ReactNode;
  control: ReactNode;
  highlight?: boolean;
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        columnGap: 2,
        rowGap: 1,
        py: 1.5,
        px: highlight ? 1.5 : 0,
        my: highlight ? 0.5 : 0,
        borderRadius: 1.5,
        border: highlight ? `1px solid color-mix(in srgb, ${palette.primary} 35%, transparent)` : 'none',
        backgroundColor: highlight ? `color-mix(in srgb, ${palette.primary} 6%, transparent)` : 'transparent',
      }}
    >
      <Box sx={{ flex: '1 1 180px', minWidth: 0 }}>
        <Typography variant="body1" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {hint}
        </Typography>
      </Box>
      <Box sx={{ flexShrink: 0, maxWidth: '100%' }}>{control}</Box>
    </Box>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { Box, CircularProgress, LinearProgress, Typography } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import { useT } from '@/i18n';
import { LogoMark } from '@/components/layout/LogoMark';
import { palette } from '@/lib/palette';

// screen = app start, page = content area, section = card or dialog, inline = next to text
type LoaderSize = 'screen' | 'page' | 'section' | 'inline';

interface LoaderProps {
  label: string;
  size?: LoaderSize;
  detail?: string;
  // 0-100; omit for an indeterminate wait.
  progress?: number;
  sx?: SxProps<Theme>;
}

// Longer waits are usually the server waking up.
const SLOW_AFTER_MS = 5000;

const SPINNER_SIZE: Record<LoaderSize, number> = { screen: 40, page: 40, section: 28, inline: 18 };
const PADDING_Y: Record<LoaderSize, number> = { screen: 0, page: 8, section: 4, inline: 0 };

// The app's loading indicator; always says what is loading.
export function Loader({ label, size = 'page', detail, progress, sx }: LoaderProps) {
  const t = useT();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  if (size === 'inline') {
    return (
      <Box role="status" sx={[{ display: 'flex', alignItems: 'center', gap: 1 }, ...(Array.isArray(sx) ? sx : [sx])]}>
        <CircularProgress size={SPINNER_SIZE.inline} />
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
      </Box>
    );
  }

  const isScreen = size === 'screen';
  return (
    <Box
      role="status"
      aria-live="polite"
      sx={[
        {
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: isScreen ? 2.5 : 1.5,
          minHeight: isScreen ? '100vh' : undefined,
          px: 3,
          py: PADDING_Y[size],
          textAlign: 'center',
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {isScreen && (
        <Typography variant="h4" sx={{ display: 'inline-flex', alignItems: 'center', gap: '0.4em', fontWeight: 'bold', color: palette.primary }}>
          <LogoMark />
          MediaVault
        </Typography>
      )}
      <CircularProgress size={SPINNER_SIZE[size]} />
      <Box>
        <Typography
          variant={isScreen ? 'body1' : 'body2'}
          color={isScreen ? undefined : 'text.secondary'}
          sx={{ fontWeight: isScreen ? 600 : undefined }}
        >
          {label}
        </Typography>
        {detail && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {detail}
          </Typography>
        )}
        {slow && (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
            {t('loading.slow')}
          </Typography>
        )}
      </Box>
      {progress != null && (
        <LinearProgress
          variant="determinate"
          value={progress}
          sx={{ width: 'min(220px, 70vw)', height: 4, borderRadius: 2 }}
        />
      )}
    </Box>
  );
}

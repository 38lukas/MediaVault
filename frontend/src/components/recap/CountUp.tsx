'use client';

import { useEffect, useState } from 'react';
import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { prefersReducedMotion } from '@/utils/recap';

const DURATION_MS = 1200;

const pop = keyframes`
  0% { transform: scale(1); }
  45% { transform: scale(1.18); }
  100% { transform: scale(1); }
`;

interface CountUpProps {
  value: number;
  // Formats the in-between value (a float while counting); round inside if the number is whole.
  format: (value: number) => string;
  delayMs?: number;
}

// A number that counts up from 0 when it mounts (slides mount when shown), then pops once.
// With reduced motion it shows the final value straight away.
export function CountUp({ value, format, delayMs = 0 }: CountUpProps) {
  const [animated] = useState(() => value > 0 && !prefersReducedMotion());
  const [shown, setShown] = useState(animated ? 0 : value);

  useEffect(() => {
    if (!animated) return;
    let frame = 0;
    let start: number | null = null;
    const tick = (now: number) => {
      start ??= now + delayMs;
      const progress = Math.min(Math.max((now - start) / DURATION_MS, 0), 1);
      // Ease-out cubic: fast at first, settling on the value.
      setShown(progress === 1 ? value : value * (1 - (1 - progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animated, value, delayMs]);

  return (
    <Box
      component="span"
      sx={{
        display: 'inline-block',
        fontVariantNumeric: 'tabular-nums',
        animation: animated && shown === value ? `${pop} 0.4s ease-out` : 'none',
      }}
    >
      {format(shown)}
    </Box>
  );
}

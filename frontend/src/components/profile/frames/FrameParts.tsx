'use client';

import { keyframes } from '@emotion/react';
import { Box, type SxProps, type Theme } from '@mui/material';

// Frame geometry around the avatar: the avatar sits inside FRAME_PADDING; the ring runs in that margin.
export const FRAME_PADDING = 10;
export const RING_INSET = 2;
export const RING_WIDTH = 4;
export const RING_RADIUS = 22;

export const spin = keyframes({ from: { transform: 'rotate(0deg)' }, to: { transform: 'rotate(360deg)' } });
export const pulse = keyframes({ '0%, 100%': { opacity: 0.45 }, '50%': { opacity: 1 } });

// Rounded ring whose colours come from a rotating conic gradient; only the ring band is visible.
// The gradient square rotates (transform only), the mask stays still.
export function GradientRing({
  gradient,
  duration,
  reverse = false,
  sx,
}: {
  gradient: string;
  duration: number;
  reverse?: boolean;
  sx?: SxProps<Theme>;
}) {
  return (
    <Box
      sx={[
        {
          position: 'absolute',
          inset: RING_INSET,
          borderRadius: `${RING_RADIUS}px`,
          padding: `${RING_WIDTH}px`,
          overflow: 'hidden',
          mask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          maskComposite: 'exclude',
          WebkitMaskComposite: 'xor',
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Box
        sx={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: '150%',
          aspectRatio: '1',
          translate: '-50% -50%',
          background: gradient,
          willChange: 'transform',
          animation: `${spin} ${duration}s linear infinite${reverse ? ' reverse' : ''}`,
        }}
      />
    </Box>
  );
}

// Darker inner rim from under the ring onto the picture, so no gap is left; ends in a fine bright line.
export function RingBevel({ gradient, line, glow }: { gradient: string; line: string; glow: string }) {
  return (
    <>
      <GradientRing duration={34} reverse gradient={gradient} sx={{ inset: 4, padding: `${FRAME_PADDING - 3}px` }} />
      <Box
        sx={{
          position: 'absolute',
          inset: FRAME_PADDING,
          borderRadius: '16px', // the avatar's own
          border: `1px solid ${line}`,
          boxShadow: `inset 0 0 7px ${glow}`,
        }}
      />
    </>
  );
}

// Soft coloured glow around the ring, breathing.
export function RingGlow({ color, duration = 5, delay = 0 }: { color: string; duration?: number; delay?: number }) {
  return (
    <Box
      sx={{
        position: 'absolute',
        inset: RING_INSET,
        borderRadius: `${RING_RADIUS}px`,
        boxShadow: `0 0 16px 3px ${color}`,
        willChange: 'opacity',
        animation: `${pulse} ${duration}s ease-in-out ${delay}s infinite`,
      }}
    />
  );
}

// Small element orbiting the frame centre (wrapper spins, child sits on the top edge).
export function Orbiter({
  duration,
  delay,
  reverse = false,
  children,
}: {
  duration: number;
  delay: number;
  reverse?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        willChange: 'transform',
        animation: `${spin} ${duration}s linear ${delay}s infinite${reverse ? ' reverse' : ''}`,
      }}
    >
      <Box sx={{ position: 'absolute', left: '50%', top: -3, translate: '-50% 0' }}>{children}</Box>
    </Box>
  );
}

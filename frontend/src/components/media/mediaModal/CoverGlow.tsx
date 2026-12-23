'use client';

import { useState } from 'react';
import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';

const breathe = keyframes({ '0%, 100%': { opacity: 0.5 }, '50%': { opacity: 0.65 } });
const FADE_DOWN = 'linear-gradient(to bottom, #000, rgba(0,0,0,0.5) 36%, rgba(0,0,0,0.2) 65%, transparent)';

// The blurred cover as light: "around" shines out behind the dialog, "inside" tints its upper part.
// A blur needs no pixel access, so it works for covers of any host. The parent isolates its layers.
export function CoverGlow({ url, place }: { url: string; place: 'around' | 'inside' }) {
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  if (!url) return null;
  const around = place === 'around';
  return (
    <Box
      key={url}
      aria-hidden
      sx={{
        position: 'absolute',
        zIndex: -1,
        pointerEvents: 'none',
        opacity: loadedUrl !== url ? 0 : around ? 1 : 0.8,
        transition: 'opacity 700ms ease-out',
        ...(around
          ? { inset: '-10px' }
          : {
              // Fixed height: the tint stays put when a tab changes the dialog height.
              inset: '0 0 auto',
              height: 440,
              overflow: 'hidden',
              // The cover only colours this grey, so white and neon covers stay dark enough for text.
              backgroundColor: '#2a2a2a',
              maskImage: FADE_DOWN,
            }),
      }}
    >
      <Box
        component="img"
        src={url}
        alt=""
        onLoad={() => setLoadedUrl(url)}
        sx={{
          display: 'block',
          width: '100%',
          height: '100%',
          // Stretched on purpose: all colours of the cover show up, not just its middle.
          objectFit: 'fill',
          ...(around
            ? {
                filter: 'blur(52px) saturate(1.5) brightness(0.75)',
                opacity: 0.6,
                animation: `${breathe} 10s ease-in-out infinite`,
                '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
              }
            : { filter: 'blur(80px)', mixBlendMode: 'color', transform: 'scale(1.4)' }),
        }}
      />
    </Box>
  );
}

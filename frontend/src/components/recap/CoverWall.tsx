'use client';

import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { palette } from '@/lib/palette';
import { useIsMobile } from '@/lib/useIsMobile';

const COLUMNS = 8;
const PHONE_COLUMNS = 4; // Fewer, larger covers on phones so they stay recognizable.
const MIN_PER_COLUMN = 5; // Short lists repeat so every column is filled.

const driftUp = keyframes`
  from { transform: translateY(0); }
  to { transform: translateY(-50%); }
`;
const driftDown = keyframes`
  from { transform: translateY(-50%); }
  to { transform: translateY(0); }
`;

// Spreads covers over the columns (round robin), repeating them until each column has enough.
function columnsOf(covers: readonly string[], count: number): string[][] {
  const columns: string[][] = Array.from({ length: count }, () => []);
  const total = Math.max(covers.length, count * MIN_PER_COLUMN);
  for (let i = 0; i < total; i++) {
    // Offset each lap so repeated covers don't line up in the same column.
    const lap = Math.floor(i / covers.length);
    columns[(i + lap) % count].push(covers[i % covers.length]);
  }
  return columns;
}

// Slowly drifting mosaic of the year's covers, tilted and dimmed, behind the intro slide.
export function CoverWall({ covers }: { covers: readonly string[] }) {
  const isMobile = useIsMobile();
  if (covers.length === 0) return null;
  const count = isMobile ? PHONE_COLUMNS : COLUMNS;
  const columns = columnsOf(covers, count);

  return (
    <Box aria-hidden sx={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      <Box
        sx={{
          position: 'absolute',
          inset: '-35% -15%',
          display: 'grid',
          gridTemplateColumns: `repeat(${count}, 1fr)`,
          gap: 1.5,
          transform: 'rotate(-10deg)',
          opacity: 0.4,
        }}
      >
        {columns.map((column, index) => (
          <Box key={index} sx={{ overflow: 'hidden' }}>
            {/* Two copies of the column, so moving by -50% loops seamlessly. */}
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 1.5,
                animation: `${index % 2 ? driftDown : driftUp} ${70 + (index % 3) * 15}s linear infinite`,
                '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
              }}
            >
              {[...column, ...column].map((src, i) => (
                <Box
                  key={i}
                  component="img"
                  src={src}
                  alt=""
                  loading="lazy"
                  sx={{ width: '100%', aspectRatio: '2 / 3', objectFit: 'cover', borderRadius: 1.5, display: 'block' }}
                />
              ))}
            </Box>
          </Box>
        ))}
      </Box>
      {/* Dark vignette keeps the heading readable. */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(60% 55% at 50% 45%, ${palette.surface} 0%, color-mix(in srgb, ${palette.surface} 75%, transparent) 55%, color-mix(in srgb, ${palette.surface} 35%, transparent) 100%)`,
        }}
      />
    </Box>
  );
}

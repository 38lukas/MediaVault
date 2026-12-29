import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { RARITY, type Rarity } from '@/lib/rarity';

const spin = keyframes({ to: { transform: 'rotate(1turn)' } });
const pulse = keyframes({ from: { opacity: 0.6 }, to: { opacity: 1 } });
const sweep = keyframes({
  from: { opacity: 1, transform: 'translateX(-60%)' },
  to: { opacity: 1, transform: 'translateX(60%)' },
});
const slowSweep = keyframes({
  '0%, 55%': { opacity: 0, transform: 'translateX(-60%)' },
  '60%, 90%': { opacity: 1 },
  '100%': { opacity: 0, transform: 'translateX(60%)' },
});

const STILL = '@media (prefers-reduced-motion: reduce)';
const HOVER = '@media (hover: hover)';

// Frame and glow behind a card's cover. It reaches past the card, so the cover keeps its size.
export function RarityFrame({ rarity }: { rarity: Rarity }) {
  const { width, edge, glow, spin: seconds } = RARITY[rarity];
  return (
    <>
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: 0,
          borderRadius: 'inherit',
          boxShadow: glow,
          pointerEvents: 'none',
          ...(rarity === 'legendary' && {
            animation: `${pulse} 3.2s ease-in-out infinite alternate`,
            [STILL]: { animation: 'none' },
          }),
        }}
      />
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: `-${width}px`,
          borderRadius: `calc(var(--card-radius) + ${width}px)`,
          overflow: 'hidden',
          pointerEvents: 'none',
          ...(!seconds && { background: edge }),
        }}
      >
        {seconds && (
          // A square wide enough to cover the card at every angle.
          <Box
            sx={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              width: '200%',
              aspectRatio: '1',
              m: '-100% 0 0 -100%',
              background: edge,
              animation: `${spin} ${seconds}s linear infinite`,
              [STILL]: { animation: 'none' },
            }}
          />
        )}
      </Box>
    </>
  );
}

const streakSx = {
  position: 'absolute',
  inset: '-20% -60%',
  pointerEvents: 'none',
  opacity: 0,
  background: 'linear-gradient(105deg, transparent 42%, rgba(255,255,255,0.34) 50%, transparent 58%)',
} as const;

// A streak of light that crosses the cover once when it is pointed at, with every rating and without one.
export function CardFlash() {
  return (
    <Box
      aria-hidden
      sx={{
        ...streakSx,
        [HOVER]: { '.media-card:hover &': { animation: `${sweep} 0.8s ease-out` } },
        [STILL]: { display: 'none' },
      }}
    />
  );
}

// Light over the cover: a shimmer for "epic", for "legendary" a holo shimmer and a streak every few seconds.
// follow: the light moves with the mouse (MediaCard sets --shine-x and --shine-y); "epic" only shimmers with it.
export function RarityShine({ rarity, follow = false }: { rarity: Rarity; follow?: boolean }) {
  if (rarity === 'epic' && follow) {
    return (
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          opacity: 0,
          mixBlendMode: 'color-dodge',
          background: 'linear-gradient(115deg, transparent 35%, #d9b3ff 50%, transparent 65%)',
          backgroundSize: '260% 260%',
          backgroundPosition: 'var(--shine-x, 50%) var(--shine-y, 50%)',
          transition: 'opacity 0.3s',
          [HOVER]: { '.media-card:hover &': { opacity: 0.5 } },
          [STILL]: { display: 'none' },
        }}
      />
    );
  }
  if (rarity !== 'legendary') return null;
  return (
    <>
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          opacity: 0,
          mixBlendMode: 'color-dodge',
          background: 'linear-gradient(115deg, #ff5f8f, #ffd75e 25%, #5effc3 45%, #5eb1ff 65%, #c77dff 85%, #ff5f8f)',
          ...(follow && { backgroundSize: '260% 260%', backgroundPosition: 'var(--shine-x, 50%) var(--shine-y, 50%)' }),
          transition: 'opacity 0.3s',
          [HOVER]: { '.media-card:hover &': { opacity: follow ? 0.4 : 0.28 } },
          '.media-card:focus-visible &': { opacity: 0.28 },
        }}
      />
      <Box
        aria-hidden
        sx={{ ...streakSx, animation: `${slowSweep} 5.5s ease-in-out infinite`, [STILL]: { display: 'none' } }}
      />
    </>
  );
}

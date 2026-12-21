'use client';

import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { useIsMobile } from '@/lib/useIsMobile';
import { seededRandom } from './random';
import { HEIGHT, Layer, SceneRoot, SceneSvg, WIDTH, ridgePath, starPath } from './shared';

const LAKE_TOP = 342; // scene y where the lake starts

const STATIC_STARS = starPath(seededRandom(3), 170, 300, 1.2);
const TWINKLE_GROUPS = [11, 17, 23].map((seed) => starPath(seededRandom(seed), 16, 260, 1.8));
const BACK_RIDGE = ridgePath(seededRandom(21), 300, 85, 16);

// Front ridge with small pines along its crest, ending at the lake shore.
const FRONT_RIDGE = (() => {
  const random = seededRandom(34);
  const crest: [number, number][] = [];
  for (let i = 0; i <= 24; i += 1) crest.push([(i / 24) * (WIDTH + 40) - 20, 328 - random() * 30]);
  let path = `M-20,${LAKE_TOP + 2}` + crest.map(([x, y]) => `L${x},${y}`).join('') + `L${WIDTH + 20},${LAKE_TOP + 2}Z`;
  for (let i = 0; i < 70; i += 1) {
    const x = random() * WIDTH;
    const segment = crest[Math.min(23, Math.floor(((x + 20) / (WIDTH + 40)) * 24))];
    const base = segment[1] + 6;
    const height = 10 + random() * 22;
    const half = height * 0.22;
    path += `M${x},${base - height}L${x + half},${base}L${x - half},${base}Z`;
  }
  return path;
})();

// Horizontal glints on the lake surface.
const GLINTS = (() => {
  const random = seededRandom(55);
  let path = '';
  for (let i = 0; i < 40; i += 1) {
    const y = LAKE_TOP + 6 + random() * (HEIGHT - LAKE_TOP - 8);
    const x = random() * WIDTH;
    const width = 20 + random() * 70;
    path += `M${x},${y}h${width}v1.2h${-width}Z`;
  }
  return path;
})();

const twinkle = keyframes({ '0%, 100%': { opacity: 0.2 }, '50%': { opacity: 1 } });
// Curtains sway sideways, stretch and brighten; only transform/opacity animate.
const curtain = keyframes({
  '0%': { transform: 'translateX(-6%) skewX(-14deg) scaleY(0.88)', opacity: 0.5 },
  '50%': { transform: 'translateX(5%) skewX(9deg) scaleY(1.15)', opacity: 1 },
  '100%': { transform: 'translateX(-6%) skewX(-14deg) scaleY(0.88)', opacity: 0.5 },
});
const shimmer = keyframes({ '0%, 100%': { opacity: 0.25 }, '50%': { opacity: 0.7 } });
// Mostly invisible; a quick streak at the start of each cycle.
const shootingStar = keyframes({
  '0%': { transform: 'translate(0, 0)', opacity: 0 },
  '1%': { opacity: 1 },
  '6%': { transform: 'translate(22%, 14%)', opacity: 0 },
  '100%': { transform: 'translate(22%, 14%)', opacity: 0 },
});

// Separate curtains at different places, so the sky keeps dark gaps between them.
const BANDS = [
  { top: '2%', left: '-8%', width: '62%', height: '52%', duration: 18, delay: -4, from: 'rgba(70,255,170,0.95)', to: 'rgba(40,220,200,0.55)' },
  { top: '8%', left: '38%', width: '55%', height: '46%', duration: 23, delay: -11, from: 'rgba(120,255,150,0.8)', to: 'rgba(150,100,255,0.6)' },
  { top: '-4%', left: '62%', width: '50%', height: '50%', duration: 29, delay: -17, from: 'rgba(110,140,255,0.7)', to: 'rgba(255,90,200,0.5)' },
];

// Fade a curtain at its bottom and both ends.
const CURTAIN_MASK = {
  maskImage:
    'linear-gradient(to bottom, transparent 0%, #000 30%, #000 50%, transparent 90%), linear-gradient(90deg, transparent 8%, #000 35%, #000 65%, transparent 92%)',
  maskComposite: 'intersect',
  WebkitMaskComposite: 'source-in',
} as const;

const SHOOTING_STARS = [
  { top: '8%', left: '18%', duration: 11, delay: -2 },
  { top: '3%', left: '52%', duration: 17, delay: -9 },
];

// Night sky over mountains and a still lake: shifting aurora curtains, twinkling and shooting stars.
export function AuroraBackground() {
  // Phones skip one twinkle group and the shooting stars.
  const isMobile = useIsMobile();
  return (
    <SceneRoot background="linear-gradient(to bottom, #030614 0%, #081230 55%, #0f1f3c 85%, #0a1428 100%)">
      <SceneSvg>
        <path d={STATIC_STARS} fill="#dfe8ff" opacity={0.55} />
      </SceneSvg>
      {TWINKLE_GROUPS.slice(0, isMobile ? 2 : undefined).map((stars, group) => (
        <Layer
          key={`tw-${group}`}
          sx={{
            willChange: 'opacity',
            animation: `${twinkle} ${3 + group * 1.3}s ease-in-out ${-group * 1.7}s infinite`,
          }}
        >
          <SceneSvg>
            <path d={stars} fill="#ffffff" />
          </SceneSvg>
        </Layer>
      ))}

      {SHOOTING_STARS.slice(0, isMobile ? 1 : undefined).map((star, index) => (
        <Layer
          key={`ss-${index}`}
          sx={{
            willChange: 'transform, opacity',
            animation: `${shootingStar} ${star.duration}s linear ${star.delay}s infinite`,
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              top: star.top,
              left: star.left,
              width: 'clamp(40px, 8%, 120px)',
              height: 2,
              borderRadius: 2,
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.95))',
              transform: 'rotate(32deg)',
              transformOrigin: '100% 50%',
            }}
          />
        </Layer>
      ))}

      {BANDS.map((band, index) => (
        <Box
          key={`band-${index}`}
          sx={{
            position: 'absolute',
            left: band.left,
            width: band.width,
            top: band.top,
            height: band.height,
            transformOrigin: '50% 0%',
            mixBlendMode: 'screen',
            willChange: 'transform, opacity',
            animation: `${curtain} ${band.duration}s ease-in-out ${band.delay}s infinite`,
          }}
        >
          {/* Soft glow. */}
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              background: `radial-gradient(ellipse 50% 60% at 50% 40%, ${band.from}, ${band.to} 45%, transparent 75%)`,
              filter: 'blur(18px)',
            }}
          />
          {/* Vertical rays that make it read as a curtain. */}
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              // Two overlapping ray patterns with unrelated periods, so the rays look irregular.
              background: `repeating-linear-gradient(90deg, ${band.from} 0px, transparent 4px, transparent 19px), repeating-linear-gradient(90deg, transparent 0px, ${band.to} 6px, transparent 13px, transparent 31px)`,
              opacity: 0.3,
              filter: 'blur(1.5px)',
              ...CURTAIN_MASK,
            }}
          />
        </Box>
      ))}

      <SceneSvg>
        <defs>
          <linearGradient id="aurora-lake" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0d2a3a" />
            <stop offset="1" stopColor="#040914" />
          </linearGradient>
        </defs>
        <path d={BACK_RIDGE} fill="#0a1427" />
        <rect x={-20} y={LAKE_TOP} width={WIDTH + 40} height={HEIGHT - LAKE_TOP + 10} fill="url(#aurora-lake)" />
        <path d={FRONT_RIDGE} fill="#03070f" />
      </SceneSvg>

      {/* Aurora reflected in the lake, gently shimmering. */}
      <Layer sx={{ willChange: 'opacity', animation: `${shimmer} 6s ease-in-out infinite` }}>
        <SceneSvg>
          <defs>
            <linearGradient id="aurora-reflection" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0.1" stopColor="rgba(60,255,170,0)" />
              <stop offset="0.35" stopColor="rgba(60,255,170,0.35)" />
              <stop offset="0.65" stopColor="rgba(120,140,255,0.3)" />
              <stop offset="0.9" stopColor="rgba(255,90,200,0)" />
            </linearGradient>
          </defs>
          <path d={GLINTS} fill="url(#aurora-reflection)" />
        </SceneSvg>
      </Layer>
    </SceneRoot>
  );
}

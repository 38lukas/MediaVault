'use client';

import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { seededRandom } from '../backgrounds/random';
import { Snowflake, frostPath, snowflake } from '../ice';
import { FRAME_PADDING, GradientRing, Orbiter, RingGlow, spin } from './FrameParts';

// The frame is drawn on a 180 x 180 grid: the 160 px picture plus its padding.
const GRID = 180;
const RING = 4; // distance of the ring's centre line from the edge
const RADIUS = 20;

const gleam = keyframes({ '0%, 45%, 100%': { opacity: 0 }, '70%': { opacity: 1 } });
const flash = keyframes({
  '0%, 55%, 100%': { opacity: 0, transform: 'scale(0.3) rotate(0deg)' },
  '78%': { opacity: 1, transform: 'scale(1) rotate(45deg)' },
});

const TINTS = ['cyan', 'azure', 'violet'] as const;
// Tip, body and root colour of the lit, middle and shaded face.
const FACES: Record<(typeof TINTS)[number], [string, string, string][]> = {
  cyan: [
    ['#ffffff', '#c4f5ff', '#5fd0f5'],
    ['#eafcff', '#6fd2f5', '#2a93cf'],
    ['#a6e9ff', '#2b8fca', '#0f4f8c'],
  ],
  azure: [
    ['#ffffff', '#a9dcff', '#4aa5f0'],
    ['#dff2ff', '#4fa8ee', '#1f6cc4'],
    ['#8accff', '#1f6fc2', '#0b3c80'],
  ],
  violet: [
    ['#ffffff', '#d3dcff', '#86a8fa'],
    ['#f0f2ff', '#8fb0fb', '#4a78d8'],
    ['#b9c9ff', '#4c74cf', '#203f91'],
  ],
};

interface Crystal {
  transform: string;
  length: number;
  tint: (typeof TINTS)[number];
  faces: string[];
  edges: string;
}

interface Cluster {
  quarter: number; // quarter turns away from the top right corner
  seed: number;
  count: number;
  reach: number; // how far the ice creeps along both edges
  size: number;
  shift: number; // moves the tallest crystals off the corner
}

const CLUSTERS: Cluster[] = [
  { quarter: 0, seed: 14, count: 17, reach: 54, size: 25, shift: -7 },
  { quarter: 2, seed: 39, count: 13, reach: 42, size: 20, shift: 9 },
  { quarter: 1, seed: 52, count: 7, reach: 27, size: 11, shift: 5 },
  { quarter: 3, seed: 77, count: 6, reach: 23, size: 9, shift: -4 },
];

// Every crystal grows out of the ring with its own length, lean, facets and tint.
function growCluster({ quarter, seed, count, reach, size, shift }: Cluster): Crystal[] {
  const random = seededRandom(seed);
  const arc = (RADIUS * Math.PI) / 4;
  const centre = GRID - RING - RADIUS;
  return Array.from({ length: count }, (_, index) => {
    const d = ((index + random() * 0.8) / (count - 0.2)) * 2 * reach - reach;
    const onArc = Math.max(-arc, Math.min(arc, d));
    const normal = -Math.PI / 4 + onArc / RADIUS;
    const x = centre + RADIUS * Math.cos(normal) + Math.min(0, d + arc);
    const y = GRID - centre + RADIUS * Math.sin(normal) + Math.max(0, d - arc);
    const envelope = Math.max(0, 1 - Math.abs(d - shift) / (reach + Math.abs(shift)));
    const length = 3.5 + size * envelope ** 1.4 * (0.5 + random() * 0.55);
    // Leans towards the corner, like ice pushed by the wind.
    const lean = normal + Math.PI / 2 - (d / reach) * 0.4 + (random() - 0.5) * 0.5;
    const w = 1.1 + length * (0.09 + random() * 0.07);
    const tip = `${((random() - 0.5) * w).toFixed(2)},${(-length).toFixed(2)}`;
    const shoulder = () => -length * (0.62 + random() * 0.22);
    const xs = [-w, w * (-0.45 + random() * 0.25), w * (0.2 + random() * 0.35), w];
    const tops = xs.map((edge) => `${edge.toFixed(2)},${shoulder().toFixed(2)}`);
    const roots = xs.map((edge) => `${(edge * 0.75).toFixed(2)},3`);
    // Light comes from the top left, whichever way the crystal points.
    const direction = lean + (quarter * Math.PI) / 2;
    const flip = 0.5 * Math.cos(direction) + 0.86 * Math.sin(direction) < 0 ? -1 : 1;
    return {
      transform: `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((lean * 180) / Math.PI).toFixed(1)}) scale(${flip} 1)`,
      length,
      tint: TINTS[Math.floor(random() ** 1.5 * TINTS.length)],
      faces: [0, 1, 2].map((i) => `M${tip}L${tops[i]}L${roots[i]}L${roots[i + 1]}L${tops[i + 1]}Z`),
      edges: `M${tip}L${tops[1]}L${roots[1]}M${tip}L${tops[2]}`,
    };
  }).sort((a, b) => b.length - a.length);
}
const GROWN = CLUSTERS.map((cluster) => ({ ...cluster, crystals: growCluster(cluster) }));

// Icicles of uneven width and length below the ring.
const ICICLES = (() => {
  const random = seededRandom(23);
  const icicles: { body: string; shine: string }[] = [];
  let x = 58;
  while (x < 142) {
    const w = 4 + random() * 4;
    // Slow wave, so long and short groups alternate.
    const length = (5 + random() * 9) * (1 + 0.55 * Math.sin(x / 7));
    const tip = x + w * (0.35 + random() * 0.3);
    const y = GRID - RING;
    const at = (part: number, down: number) => `${(x + w * part).toFixed(2)},${(y + length * down).toFixed(2)}`;
    const end = `${tip.toFixed(2)},${(y + length).toFixed(2)}`;
    icicles.push({
      body: `M${at(0, 0)}Q${at(0.32, 0.35)} ${end}Q${at(0.72, 0.35)} ${at(1, 0)}Z`,
      shine: `M${at(0.25, 0.05)}Q${at(0.42, 0.4)} ${end}Q${at(0.5, 0.4)} ${at(0.45, 0.05)}Z`,
    });
    x += w * (0.65 + random() * 0.5);
  }
  return icicles;
})();

const FROST = [
  { quarter: 0, path: frostPath(5, [[1.75, 24], [2.45, 36], [3.02, 29]], 3.2) },
  { quarter: 2, path: frostPath(16, [[1.68, 31], [2.25, 27], [2.95, 22]], 3.2) },
];

const FLAKES = [
  { shape: snowflake(2), size: 14, duration: 15, turn: 7 },
  { shape: snowflake(5), size: 10, duration: 21, turn: 9 },
  { shape: snowflake(8), size: 12, duration: 26, turn: 11 },
  { shape: snowflake(3), size: 8, duration: 18, turn: 6 },
];

const SPARKLES = [
  { top: -10, right: 4, size: 14, duration: 3.6, delay: 0 },
  { bottom: 6, left: -11, size: 13, duration: 4.2, delay: -1.6 },
  { bottom: -20, left: '56%', size: 11, duration: 3.9, delay: -2.4 },
  { top: 4, left: '24%', size: 10, duration: 4.6, delay: -3.1 },
];

const quarterTurn = (quarter: number) => `rotate(${quarter * 90} ${GRID / 2} ${GRID / 2})`;

function FrameSvg({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox={`0 0 ${GRID} ${GRID}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      {children}
    </svg>
  );
}

// Ice: a frozen ring with a running gleam that crystals, frost and icicles grow out of, and circling snowflakes.
export function IceFrame() {
  return (
    <>
      <RingGlow color="rgba(110,215,255,0.6)" duration={5} />
      {/* Bevel of darker ice that reaches from under the ring onto the picture, so no gap is left. */}
      <GradientRing
        duration={34}
        reverse
        gradient="conic-gradient(#0d4a80, #3fa9dc, #0f5c96, #9fe6fb, #1a6fae, #123f7c, #58bfe8, #0d4a80)"
        sx={{ inset: 4, padding: `${FRAME_PADDING - 3}px` }}
      />
      <Box
        sx={{
          position: 'absolute',
          inset: FRAME_PADDING,
          borderRadius: '16px',
          border: '1px solid rgba(226,249,255,0.75)',
          boxShadow: 'inset 0 0 7px rgba(150,225,255,0.55)',
        }}
      />
      <GradientRing
        duration={16}
        gradient="conic-gradient(#ffffff, #8fe3ff, #2a93cf, #bff1ff, #a9b8ff, #5cc8f2, #14689f, #a9ebff, #ffffff)"
      />
      <GradientRing duration={3.8} gradient="conic-gradient(transparent 0 80%, rgba(255,255,255,0.95) 90%, transparent 97%)" />

      <FrameSvg>
        <defs>
          {TINTS.flatMap((tint) =>
            FACES[tint].map(([tip, body, root], face) => (
              // The root fades out, so the crystal melts into the ring instead of sitting on it.
              <linearGradient key={`${tint}${face}`} id={`ice-frame-${tint}-${face}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={tip} />
                <stop offset="0.4" stopColor={body} stopOpacity="0.95" />
                <stop offset="0.75" stopColor={root} stopOpacity="0.85" />
                <stop offset="1" stopColor={root} stopOpacity="0" />
              </linearGradient>
            )),
          )}
          <linearGradient id="ice-frame-icicle" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#bdf1ff" />
            <stop offset="0.5" stopColor="#4fb9e8" stopOpacity="0.9" />
            <stop offset="1" stopColor="#e8fbff" stopOpacity="0.85" />
          </linearGradient>
          <radialGradient id="ice-frame-frost" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="34">
            <stop offset="0.1" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="1" stopColor="#c9f3ff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="ice-frame-haze">
            <stop offset="0" stopColor="#9fe8ff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#4fb8ff" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Frost creeping over the edge of the picture; the middle stays clear. */}
        {FROST.map(({ quarter, path }) => (
          <g key={quarter} transform={quarterTurn(quarter)}>
            <circle cx={GRID - 12} cy={12} r={30} fill="url(#ice-frame-haze)" />
            <g transform={`translate(${GRID - 11} 11)`}>
              <path d={path} fill="none" stroke="url(#ice-frame-frost)" strokeWidth={0.32} strokeLinecap="round" />
            </g>
          </g>
        ))}

        {ICICLES.map(({ body, shine }) => (
          <g key={body}>
            <path d={body} fill="url(#ice-frame-icicle)" />
            <path d={shine} fill="#ffffff" fillOpacity={0.75} />
          </g>
        ))}

        {GROWN.map(({ quarter, crystals }) => (
          <g key={quarter} transform={quarterTurn(quarter)}>
            {crystals.map(({ transform, tint, faces, edges }) => (
              <g key={transform} transform={transform}>
                {faces.map((face, index) => (
                  <path key={index} d={face} fill={`url(#ice-frame-${tint}-${index})`} />
                ))}
                <path d={edges} fill="none" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={0.35} />
              </g>
            ))}
          </g>
        ))}
      </FrameSvg>

      {/* Light wandering from cluster to cluster. */}
      {GROWN.map(({ quarter, crystals }) => (
        <Box
          key={quarter}
          sx={{ position: 'absolute', inset: 0, willChange: 'opacity', animation: `${gleam} 6s ease-in-out ${quarter * 1.5 - 6}s infinite` }}
        >
          <FrameSvg>
            <g transform={quarterTurn(quarter)}>
              {crystals.map(({ transform, faces }) => (
                <path key={transform} transform={transform} d={faces[1]} fill="url(#ice-frame-cyan-0)" />
              ))}
            </g>
          </FrameSvg>
        </Box>
      ))}

      {FLAKES.map(({ shape, size, duration, turn }, index) => (
        <Orbiter key={index} duration={duration} delay={-index * 6.5} reverse={index % 2 === 1}>
          <Box sx={{ width: size, height: size, willChange: 'transform', animation: `${spin} ${turn}s linear infinite` }}>
            <Snowflake shape={shape} stroke={1} />
          </Box>
        </Orbiter>
      ))}

      {SPARKLES.map(({ size, duration, delay, ...place }, index) => (
        <Box
          key={index}
          sx={{
            position: 'absolute',
            ...place,
            width: size,
            height: size,
            willChange: 'transform, opacity',
            animation: `${flash} ${duration}s ease-in-out ${delay}s infinite`,
          }}
        >
          <svg viewBox="0 0 10 10" width="100%" height="100%" style={{ display: 'block' }}>
            <path d="M5,0 L5.7,4.3 L10,5 L5.7,5.7 L5,10 L4.3,5.7 L0,5 L4.3,4.3Z" fill="#ffffff" />
          </svg>
        </Box>
      ))}
    </>
  );
}

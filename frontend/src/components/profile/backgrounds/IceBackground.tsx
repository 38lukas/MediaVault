'use client';

import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { useIsMobile } from '@/lib/useIsMobile';
import { Snowflake, frostPath, snowflake } from '../ice';
import { seededRandom } from './random';
import { HEIGHT, Layer, SceneRoot, SceneSvg, WIDTH, starPath } from './shared';

const LAKE_TOP = 318; // scene y where the frozen lake starts
const MOON = { x: 965, y: 66 };

const STARS = starPath(seededRandom(8), 120, 220, 1.1);
const TWINKLE_STARS = starPath(seededRandom(19), 22, 200, 1.9);

type Point = [number, number];
const polygon = (points: Point[]) => `M${points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}Z`;

// Faceted ice peaks: the side facing the moon is lit, the other one lies in shadow.
function icePeaks(seed: number, count: number, minHeight: number, maxHeight: number) {
  const random = seededRandom(seed);
  return Array.from({ length: count }, (_, index) => {
    const x = ((index + 0.2 + random() * 0.6) / count) * (WIDTH + 80) - 40;
    const height = minHeight + random() * (maxHeight - minHeight);
    const tip: Point = [x, LAKE_TOP - height];
    const left: Point = [x - height * (0.9 + random() * 0.5), LAKE_TOP + 2];
    const right: Point = [x + height * (0.9 + random() * 0.5), LAKE_TOP + 2];
    const ridge: Point[] = [0.22, 0.45, 0.7, 1].map((part, step) => [
      x + (step % 2 ? -1 : 1) * height * 0.09 * (0.5 + random()),
      LAKE_TOP + 2 - height * (1 - part),
    ]);
    const sides = [polygon([tip, ...ridge, left]), polygon([tip, ...ridge, right])];
    // Smaller facet that breaks up the lit side.
    const facing = x > MOON.x ? 0 : 1;
    const outer = facing === 0 ? left : right;
    const facet = polygon([tip, ridge[1], [(ridge[2][0] + outer[0]) / 2, LAKE_TOP - height * 0.36]]);
    return { lit: sides[facing], shade: sides[1 - facing], facet };
  });
}
const FAR_PEAKS = icePeaks(12, 9, 90, 185);
const NEAR_PEAKS = icePeaks(29, 11, 35, 85);

interface Crystal {
  left: string;
  middle: string;
  right: string;
  edges: string;
  tip: Point;
}

// Cluster of ice prisms fanning out from one spot; the back ones come first.
function crystalCluster(seed: number, x: number, base: number, count: number, size: number): Crystal[] {
  const random = seededRandom(seed);
  const lean = random() - 0.5;
  const crystals = Array.from({ length: count }, (_, index) => {
    const spread = Math.max(-1, Math.min(1, ((index + random() * 0.9) / (count - 0.5)) * 2 - 1));
    // Every third one stays a short shard, so no cluster looks like a tidy fan.
    const height = size * (1 - Math.abs(spread - lean) * 0.5) * (index % 3 === 1 ? 0.25 + random() * 0.2 : 0.65 + random() * 0.45);
    return { spread, height, width: height * (0.13 + random() * 0.12) + 4, tilt: spread * 0.62 + lean * 0.3 + (random() - 0.5) * 0.3 };
  }).sort((a, b) => b.height - a.height);
  return crystals.map(({ spread, height, width, tilt }) => {
    const at = (px: number, py: number): Point => [
      x + spread * size * 0.36 + px * Math.cos(tilt) - py * Math.sin(tilt),
      base + px * Math.sin(tilt) + py * Math.cos(tilt),
    ];
    const half = width / 2;
    const inner = [-half * 0.35, half * 0.45];
    const shoulder = -height * 0.8;
    const tip = at(half * 0.15, -height);
    const a = at(-half, shoulder * 0.96);
    const b = at(inner[0], shoulder * 0.88);
    const c = at(inner[1], shoulder * 0.9);
    const d = at(half, shoulder);
    const foot = [at(-half * 0.8, 6), at(inner[0], 8), at(inner[1], 8), at(half * 0.8, 6)];
    const line = (from: Point, to: Point) => `M${from[0].toFixed(1)},${from[1].toFixed(1)}L${to[0].toFixed(1)},${to[1].toFixed(1)}`;
    return {
      left: polygon([tip, a, foot[0], foot[1], b]),
      middle: polygon([tip, b, foot[1], foot[2], c]),
      right: polygon([tip, c, foot[2], foot[3], d]),
      edges: line(tip, a) + line(tip, b) + line(tip, c) + line(tip, d) + line(b, foot[1]) + line(a, foot[0]),
      tip,
    };
  });
}

// Flat, uneven heap of snow that runs out thin on both sides.
function snowDrift(seed: number, x: number, base: number, halfWidth: number, height: number): string {
  const random = seededRandom(seed);
  const steps = 9;
  const points = Array.from({ length: steps + 1 }, (_, i): Point => {
    const part = i / steps;
    return [x - halfWidth + part * halfWidth * 2, base - Math.sin(part * Math.PI) ** 1.5 * height * (0.6 + random() * 0.6)];
  });
  let path = `M${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}`;
  for (let i = 1; i < points.length; i += 1) {
    const [fromX, fromY] = points[i - 1];
    const [toX, toY] = points[i];
    const middle = ((fromX + toX) / 2).toFixed(1);
    path += `C${middle},${fromY.toFixed(1)} ${middle},${toY.toFixed(1)} ${toX.toFixed(1)},${toY.toFixed(1)}`;
  }
  return `${path}Q${x.toFixed(1)},${(base + height * 0.45).toFixed(1)} ${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}Z`;
}

// Spread so that narrow headers, which only show the middle, still get two big clusters.
const CLUSTERS = [
  { x: 70, base: 372, count: 11, size: 190, seed: 4 },
  { x: 525, base: 356, count: 9, size: 140, seed: 11 },
  { x: 1105, base: 366, count: 13, size: 190, seed: 27 },
  { x: 1500, base: 378, count: 11, size: 215, seed: 35 },
].map((cluster) => ({
  ...cluster,
  crystals: crystalCluster(cluster.seed, cluster.x, cluster.base, cluster.count, cluster.size),
  drifts: [
    snowDrift(cluster.seed, cluster.x, cluster.base + 14, cluster.size, 20),
    snowDrift(cluster.seed + 1, cluster.x - cluster.size * 0.1, cluster.base + 13, cluster.size * 0.72, 12),
  ],
}));

// Cracks running through the lake ice, flatter towards the horizon.
const CRACKS = (() => {
  const random = seededRandom(61);
  let path = '';
  for (let i = 0; i < 17; i += 1) {
    let x = random() * WIDTH;
    let y = LAKE_TOP + 8 + random() * 60;
    const direction = random() > 0.5 ? 1 : -1;
    path += `M${x.toFixed(1)},${y.toFixed(1)}`;
    for (let step = 0; step < 5; step += 1) {
      const depth = (y - LAKE_TOP) / (HEIGHT - LAKE_TOP);
      x += direction * (18 + random() * 50) * (0.5 + depth);
      y += (random() - 0.25) * 22 * (0.25 + depth);
      path += `L${x.toFixed(1)},${y.toFixed(1)}`;
      if (random() > 0.6) {
        path += `l${(direction * (10 + random() * 24)).toFixed(1)},${(-3 - random() * 6).toFixed(1)}M${x.toFixed(1)},${y.toFixed(1)}`;
      }
    }
  }
  return path;
})();

// Icicles along the top edge, each with a bright side.
const ICICLES = (() => {
  const random = seededRandom(73);
  let body = '';
  let shine = '';
  let x = -10;
  while (x < WIDTH + 10) {
    const width = 9 + random() * 17;
    // Slow wave, so long and short groups alternate.
    const length = (7 + random() ** 2 * 42) * (1 + 0.6 * Math.sin(x / 95));
    const tip = x + width * (0.4 + random() * 0.2);
    body += `M${x.toFixed(1)},-2L${(x + width).toFixed(1)},-2L${tip.toFixed(1)},${length.toFixed(1)}Z`;
    shine += `M${(x + width * 0.3).toFixed(1)},-2L${(x + width * 0.45).toFixed(1)},-2L${tip.toFixed(1)},${(length * 0.92).toFixed(1)}Z`;
    x += width * (0.75 + random() * 0.6);
  }
  return { body, shine };
})();

const FROST = [
  frostPath(88, [[0.08, 150], [0.5, 105], [0.95, 120], [1.45, 85]], 3.5),
  frostPath(41, [[0.12, 95], [0.6, 135], [1.1, 90], [1.5, 140]], 3.5),
];

// Snow as round dots in two stacked copies of the scene, so sliding by half loops.
function snow(seed: number, count: number): string {
  const random = seededRandom(seed);
  let path = '';
  for (let i = 0; i < count; i += 1) {
    const x = (random() * WIDTH).toFixed(1);
    const y = random() * HEIGHT;
    path += `M${x},${y.toFixed(1)}h0.01M${x},${(y + HEIGHT).toFixed(1)}h0.01`;
  }
  return path;
}
const SNOW = [
  { path: snow(5, 130), size: 1.6, opacity: 0.55, duration: 22, sway: 13 },
  { path: snow(13, 60), size: 2.8, opacity: 0.75, duration: 14, sway: 9 },
  { path: snow(31, 22), size: 4.4, opacity: 0.85, duration: 9, sway: 7 },
];

// Large flakes tumbling through the picture; sizes are relative to the header height.
const FLAKES = (() => {
  const random = seededRandom(47);
  return Array.from({ length: 16 }, (_, index) => {
    const near = index % 5 === 0;
    const duration = near ? 11 + random() * 3 : 15 + random() * 11;
    return {
      left: `${((index * 0.618) % 1) * 100}%`,
      size: near ? 13 + random() * 5 : 4.5 + random() * 5,
      shape: snowflake(index),
      near,
      duration,
      delay: -random() * duration,
      sway: 5 + random() * 4,
      turn: 14 + random() * 16,
      reverse: random() > 0.5,
    };
  });
})();

const SPARKLES = CLUSTERS.flatMap(({ crystals }, cluster) =>
  crystals.slice(0, 3).map(({ tip }, index) => ({
    x: tip[0],
    y: tip[1] + 5,
    size: 15 - index * 3,
    duration: 3.4 + ((cluster + index * 2) % 5) * 0.7,
    delay: -(cluster * 1.3 + index * 1.9),
  })),
);

// Gusts of glittering wind: wrappers are as wide as the scene, so their own % moves them across.
const GUSTS = [
  { top: '22%', height: '34%', duration: 13, delay: -3 },
  { top: '48%', height: '30%', duration: 17, delay: -11 },
];
const GUST_LINES = [
  'M0,60 C120,20 230,95 370,52 S560,40 640,58',
  'M60,78 C190,44 270,104 420,70 S590,66 690,76',
  'M30,42 C150,8 250,70 380,34 S540,22 610,38',
];

const twinkle = keyframes({ '0%, 100%': { opacity: 0.15 }, '50%': { opacity: 1 } });
const breathe = keyframes({ '0%, 100%': { opacity: 0.45 }, '50%': { opacity: 1 } });
const slide = keyframes({ from: { transform: 'translateY(-50%)' }, to: { transform: 'translateY(0)' } });
const sway = keyframes({ '0%, 100%': { transform: 'translateX(-1.2%)' }, '50%': { transform: 'translateX(1.2%)' } });
const tumble = keyframes({ from: { transform: 'translateY(-25cqh)' }, to: { transform: 'translateY(115cqh)' } });
const waft = keyframes({ '0%, 100%': { transform: 'translateX(-4cqh)' }, '50%': { transform: 'translateX(9cqh)' } });
const turn = keyframes({ from: { transform: 'rotate(0deg)' }, to: { transform: 'rotate(360deg)' } });
const drift = keyframes({ from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } });
// A short flash, dark for the rest of the cycle.
const glint = keyframes({
  '0%, 62%, 100%': { transform: 'scale(0.2) rotate(0deg)', opacity: 0 },
  '80%': { transform: 'scale(1) rotate(45deg)', opacity: 1 },
});
const gust = keyframes({
  '0%': { transform: 'translateX(-70%)', opacity: 0 },
  '25%': { opacity: 0.9 },
  '55%': { opacity: 0.7 },
  '75%, 100%': { transform: 'translateX(105%)', opacity: 0 },
});

function Peaks({ peaks, lit, shade, facet }: { peaks: typeof FAR_PEAKS; lit: string; shade: string; facet: string }) {
  return peaks.map((peak, index) => (
    <g key={index}>
      <path d={peak.shade} fill={shade} />
      <path d={peak.lit} fill={lit} />
      <path d={peak.facet} fill={facet} />
    </g>
  ));
}

// Polar night over a frozen lake: moon with an ice halo, faceted peaks, glowing ice crystals,
// icicles and frost at the edges, glittering gusts and snowflakes at several depths.
export function IceBackground() {
  // Phones draw fewer large flakes and skip the wind and one snow layer.
  const isMobile = useIsMobile();
  return (
    <SceneRoot background="linear-gradient(to bottom, #031334 0%, #073a72 34%, #0f78b4 62%, #6ad8f8 80%, #0a3f6e 81%, #041a36 100%)">
      <SceneSvg>
        <defs>
          <radialGradient id="ice-moonlight">
            <stop offset="0" stopColor="#dff8ff" stopOpacity="0.75" />
            <stop offset="0.25" stopColor="#8fdcff" stopOpacity="0.32" />
            <stop offset="1" stopColor="#4fb4ff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="ice-moon" cx="0.4" cy="0.35">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.7" stopColor="#dcf5ff" />
            <stop offset="1" stopColor="#a5dcf5" />
          </radialGradient>
          <linearGradient id="ice-far-lit" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c9f6ff" />
            <stop offset="0.35" stopColor="#6fd3f5" />
            <stop offset="1" stopColor="#2a8fc6" />
          </linearGradient>
          <linearGradient id="ice-far-shade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1f7dbb" />
            <stop offset="1" stopColor="#14609a" />
          </linearGradient>
        </defs>
        <path d={STARS} fill="#d8f1ff" opacity={0.6} />
        <circle cx={MOON.x} cy={MOON.y} r={230} fill="url(#ice-moonlight)" />
        {/* Halo that ice crystals in the air draw around the moon. */}
        <circle cx={MOON.x} cy={MOON.y} r={78} fill="none" stroke="#8fe6ff" strokeOpacity={0.16} strokeWidth={9} />
        <circle cx={MOON.x} cy={MOON.y} r={78} fill="none" stroke="#c4f3ff" strokeOpacity={0.4} strokeWidth={1.4} />
        <circle cx={MOON.x} cy={MOON.y} r={26} fill="url(#ice-moon)" />
      </SceneSvg>
      <Layer sx={{ willChange: 'opacity', animation: `${twinkle} 4.5s ease-in-out infinite` }}>
        <SceneSvg>
          <path d={TWINKLE_STARS} fill="#ffffff" />
        </SceneSvg>
      </Layer>

      <SceneSvg>
        <Peaks peaks={FAR_PEAKS} lit="url(#ice-far-lit)" shade="url(#ice-far-shade)" facet="rgba(214,248,255,0.4)" />
      </SceneSvg>
      {/* Freezing mist in front of the far peaks. */}
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          bottom: '14%',
          width: '200%',
          height: '34%',
          backgroundImage:
            'radial-gradient(ellipse 20% 45% at 22% 62%, rgba(190,238,255,0.5), transparent 70%), radial-gradient(ellipse 26% 38% at 66% 70%, rgba(160,225,255,0.42), transparent 70%)',
          backgroundSize: '50% 100%',
          backgroundRepeat: 'repeat-x',
          willChange: 'transform',
          animation: `${drift} 70s linear infinite`,
        }}
      />

      <SceneSvg>
        <defs>
          <linearGradient id="ice-near-lit" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8fe4ff" />
            <stop offset="1" stopColor="#1674b0" />
          </linearGradient>
          <linearGradient id="ice-lake" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6cc6e4" />
            <stop offset="0.3" stopColor="#1c6e9e" />
            <stop offset="1" stopColor="#052038" />
          </linearGradient>
          <radialGradient id="ice-reflection">
            <stop offset="0" stopColor="#f2fdff" stopOpacity="0.85" />
            <stop offset="1" stopColor="#9fe4ff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <Peaks peaks={NEAR_PEAKS} lit="url(#ice-near-lit)" shade="#0e4470" facet="rgba(255,255,255,0.14)" />
        <rect x={-20} y={LAKE_TOP} width={WIDTH + 40} height={HEIGHT - LAKE_TOP + 10} fill="url(#ice-lake)" />
        <ellipse cx={MOON.x} cy={LAKE_TOP + 20} rx={120} ry={26} fill="url(#ice-reflection)" />
        <path d={CRACKS} fill="none" stroke="#04294a" strokeOpacity={0.5} strokeWidth={2.4} />
        <path d={CRACKS} fill="none" stroke="#e6faff" strokeOpacity={0.6} strokeWidth={1} />
      </SceneSvg>

      {/* Light breathing inside the crystals. */}
      {CLUSTERS.map((cluster, index) => (
        <Layer
          key={cluster.x}
          sx={{ willChange: 'opacity', animation: `${breathe} ${6 + index}s ease-in-out ${-index * 2.3}s infinite` }}
        >
          <SceneSvg>
            <defs>
              <radialGradient id="ice-glow">
                <stop offset="0" stopColor="#7be6ff" stopOpacity="0.75" />
                <stop offset="1" stopColor="#2aa8ff" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse
              cx={cluster.x}
              cy={cluster.base - cluster.size * 0.35}
              rx={cluster.size * 1.05}
              ry={cluster.size * 0.8}
              fill="url(#ice-glow)"
            />
          </SceneSvg>
        </Layer>
      ))}
      <SceneSvg>
        <defs>
          <linearGradient id="ice-drift" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c9f1ff" />
            <stop offset="1" stopColor="#3f9ccb" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id="ice-face-light" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.45" stopColor="#a8ebff" />
            <stop offset="1" stopColor="#2f9ed0" />
          </linearGradient>
          <linearGradient id="ice-face-middle" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c5f3ff" />
            <stop offset="0.5" stopColor="#4bbbe8" />
            <stop offset="1" stopColor="#12659b" />
          </linearGradient>
          <linearGradient id="ice-face-dark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5cc3ea" />
            <stop offset="1" stopColor="#083a68" />
          </linearGradient>
        </defs>
        {CLUSTERS.map((cluster) => (
          <g key={cluster.x}>
            {cluster.crystals.map((crystal, index) => (
              <g key={index}>
                <path d={crystal.right} fill="url(#ice-face-dark)" fillOpacity={0.94} />
                <path d={crystal.middle} fill="url(#ice-face-middle)" fillOpacity={0.94} />
                <path d={crystal.left} fill="url(#ice-face-light)" fillOpacity={0.94} />
                <path d={crystal.edges} fill="none" stroke="#f4feff" strokeOpacity={0.75} strokeWidth={0.9} />
              </g>
            ))}
            {/* Snow drifted against the foot of the cluster. */}
            <path d={cluster.drifts[0]} fill="url(#ice-drift)" />
            <path d={cluster.drifts[1]} fill="#e2f8ff" fillOpacity={0.85} />
          </g>
        ))}
      </SceneSvg>

      <SceneSvg>
        {SPARKLES.map((star, index) => (
          <g key={index} transform={`translate(${star.x.toFixed(1)} ${star.y.toFixed(1)})`}>
            <Box
              component="path"
              d={`M0,${-star.size}L1.6,-1.6L${star.size},0L1.6,1.6L0,${star.size}L-1.6,1.6L${-star.size},0L-1.6,-1.6Z`}
              fill="#ffffff"
              sx={{ animation: `${glint} ${star.duration}s ease-in-out ${star.delay}s infinite` }}
            />
          </g>
        ))}
      </SceneSvg>

      {!isMobile &&
        GUSTS.map((wind) => (
          <Box
            key={wind.top}
            sx={{
              position: 'absolute',
              left: 0,
              top: wind.top,
              width: '100%',
              height: wind.height,
              willChange: 'transform, opacity',
              animation: `${gust} ${wind.duration}s ease-in-out ${wind.delay}s infinite`,
            }}
          >
            <svg viewBox="0 0 700 120" preserveAspectRatio="none" width="70%" height="100%" style={{ display: 'block' }}>
              <defs>
                <linearGradient id="ice-gust">
                  <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="0.6" stopColor="#dff8ff" stopOpacity="0.55" />
                  <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
              </defs>
              {GUST_LINES.map((line, index) => (
                <g key={line} fill="none" stroke="url(#ice-gust)">
                  <path d={line} strokeWidth={7 - index * 2} strokeOpacity={0.28} />
                  <path d={line} strokeWidth={1.3} vectorEffect="non-scaling-stroke" />
                </g>
              ))}
            </svg>
          </Box>
        ))}

      {SNOW.slice(0, isMobile ? 2 : undefined).map((layer) => (
        <Layer key={layer.size} sx={{ willChange: 'transform', animation: `${sway} ${layer.sway}s ease-in-out infinite` }}>
          <Box
            sx={{
              position: 'absolute',
              left: '-2%',
              right: '-2%',
              top: 0,
              height: '200%',
              willChange: 'transform',
              animation: `${slide} ${layer.duration}s linear infinite`,
            }}
          >
            <SceneSvg fit="none" height={HEIGHT * 2}>
              {/* Dots drawn as line caps keep their round shape although the scene is stretched. */}
              <path
                d={layer.path}
                stroke="#f3fcff"
                strokeOpacity={layer.opacity}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                // Smaller in the little settings preview.
                style={{ strokeWidth: `clamp(0.6px, ${layer.size / 4}cqh, ${layer.size}px)` }}
              />
            </SceneSvg>
          </Box>
        </Layer>
      ))}

      {FLAKES.slice(0, isMobile ? 8 : undefined).map((flake, index) => (
        <Box
          key={index}
          sx={{
            position: 'absolute',
            top: 0,
            left: flake.left,
            width: `min(${flake.size}cqh, ${flake.size * 1.3}cqw)`,
            height: `min(${flake.size}cqh, ${flake.size * 1.3}cqw)`,
            opacity: flake.near ? 0.5 : 0.9,
            // Out of focus, close to the viewer.
            ...(flake.near && { filter: 'blur(1.2px)' }),
            willChange: 'transform',
            animation: `${tumble} ${flake.duration}s linear ${flake.delay}s infinite`,
          }}
        >
          <Box sx={{ height: '100%', willChange: 'transform', animation: `${waft} ${flake.sway}s ease-in-out ${flake.delay}s infinite` }}>
            <Box
              sx={{
                height: '100%',
                willChange: 'transform',
                animation: `${turn} ${flake.turn}s linear infinite${flake.reverse ? ' reverse' : ''}`,
              }}
            >
              <Snowflake shape={flake.shape} stroke={0.8 + (index % 3) * 0.2} />
            </Box>
          </Box>
        </Box>
      ))}

      <SceneSvg>
        <defs>
          <linearGradient id="ice-icicle" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2f9fd6" stopOpacity="0.9" />
            <stop offset="1" stopColor="#a5ecff" stopOpacity="0.75" />
          </linearGradient>
        </defs>
        <path d={ICICLES.body} fill="url(#ice-icicle)" />
        <path d={ICICLES.shine} fill="#d8f8ff" fillOpacity={0.8} />
      </SceneSvg>

      {/* Frost creeping in from two corners, like on a cold window. */}
      {[
        { left: 0, bottom: 0, transform: 'scaleY(-1)' },
        { right: 0, top: 0, transform: 'scaleX(-1)' },
      ].map((corner, index) => (
        <Box
          key={index}
          sx={{
            position: 'absolute',
            ...corner,
            // The header is tall and narrow on phones, so its width limits the size as well.
            width: 'min(62cqh, 46cqw)',
            height: 'min(62cqh, 46cqw)',
            background: 'radial-gradient(circle at 0 0, rgba(120,218,255,0.45), transparent 66%)',
          }}
        >
          <Box sx={{ height: '100%', willChange: 'opacity', animation: `${breathe} ${8 + index * 3}s ease-in-out ${-index * 4}s infinite` }}>
            <svg viewBox="0 0 160 160" width="100%" height="100%" style={{ display: 'block' }}>
              <path d={FROST[index]} fill="none" stroke="#a8ecff" strokeOpacity={0.7} strokeWidth={0.8} strokeLinecap="round" />
            </svg>
          </Box>
        </Box>
      ))}
    </SceneRoot>
  );
}

'use client';

import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { seededRandom } from './random';
import { HEIGHT, Layer, SceneRoot, SceneSvg, WIDTH, starPath } from './shared';

// Horizon height as % from the top; the stretched SVG layers use the same line (scene y = 58% of 400).
const HORIZON = 58;
const HORIZON_Y = (HORIZON / 100) * HEIGHT;

// Floor grid in screen space: depth z maps to y = 1 / z (0 = horizon, 1 = bottom edge).
const ROW_SPACING = 0.45; // depth between cross lines
const ROWS = 22;
const NEAREST = 0.6; // nearest line starts just below the bottom edge
// Each cross line moves one row closer per cycle; the next line takes its place, so it loops seamlessly.
const ROW_FRAMES = Array.from({ length: ROWS }, (_, row) => {
  const frames: Record<string, { transform: string; opacity: number }> = {};
  for (let step = 0; step <= 10; step += 1) {
    const z = NEAREST + row * ROW_SPACING - (step / 10) * ROW_SPACING;
    frames[`${step * 10}%`] = {
      transform: `translateY(${((1 / z) * 100).toFixed(2)}%)`,
      opacity: Math.max(0, Math.min(1, 1.25 - z / 9)),
    };
  }
  return keyframes(frames);
});
// Long lines from the vanishing point (centre of the horizon) out to the bottom edge.
const FLOOR_LINES = (() => {
  let path = '';
  for (let i = -16; i <= 16; i += 1) {
    path += `M${WIDTH / 2},0L${WIDTH / 2 + i * 150},100`;
  }
  return path;
})();

const STARS = starPath(seededRandom(8), 90, HORIZON_Y - 60, 1.2);
const TWINKLE = starPath(seededRandom(19), 18, HORIZON_Y - 80, 1.8);

// Low-poly mountains on the horizon, left and right of the sun.
const MOUNTAINS = (() => {
  const random = seededRandom(4);
  const points: [number, number][] = [];
  for (let i = 0; i <= 22; i += 1) {
    const x = (i / 22) * WIDTH;
    // Keep the middle low so the sun stays visible.
    const centre = Math.abs(x - WIDTH / 2) / (WIDTH / 2);
    const height = (i % 2 === 0 ? 20 : 55) * (0.3 + centre) * (0.6 + random() * 0.6);
    points.push([x, HORIZON_Y - height]);
  }
  const line = points.map(([x, y]) => `L${x},${y.toFixed(1)}`).join('');
  return {
    fill: `M0,${HORIZON_Y}${line}L${WIDTH},${HORIZON_Y}Z`,
    edge: `M0,${HORIZON_Y}${line}`,
  };
})();

const sunPulse = keyframes({ '0%, 100%': { opacity: 0.55, transform: 'scale(1)' }, '50%': { opacity: 0.9, transform: 'scale(1.06)' } });
const twinkle = keyframes({ '0%, 100%': { opacity: 0.2 }, '50%': { opacity: 1 } });
const scan = keyframes({ from: { transform: 'translateY(-100%)' }, to: { transform: 'translateY(400%)' } });

// Retro synthwave: striped sunset sun, neon mountains and an endless grid racing toward you.
export function SynthwaveBackground() {
  return (
    <SceneRoot background="linear-gradient(to bottom, #0b0120 0%, #1f0540 30%, #4a0d5e 48%, #8c1d6e 58%, #0b0120 58%)">
      <SceneSvg fit="none">
        <path d={STARS} fill="#ffd6f6" opacity={0.6} />
      </SceneSvg>
      <Layer sx={{ willChange: 'opacity', animation: `${twinkle} 3.4s ease-in-out infinite` }}>
        <SceneSvg fit="none">
          <path d={TWINKLE} fill="#ffffff" />
        </SceneSvg>
      </Layer>

      {/* Sun glow and striped sun, centred on the horizon. */}
      <Box
        sx={{
          position: 'absolute',
          left: '50%',
          bottom: `${100 - HORIZON}%`,
          width: 'min(34%, 120cqh, 520px)',
          aspectRatio: '1',
          translate: '-50% 50%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,80,170,0.55) 0%, rgba(255,80,170,0.15) 45%, transparent 70%)',
          willChange: 'transform, opacity',
          animation: `${sunPulse} 6s ease-in-out infinite`,
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          left: '50%',
          bottom: `${100 - HORIZON}%`,
          // Sized by height too, so the sun never gets clipped in short headers.
          width: 'min(18%, 62cqh, 280px)',
          aspectRatio: '1',
          translate: '-50% 22%',
          borderRadius: '50%',
          background: 'linear-gradient(to bottom, #fff27a 0%, #ffb347 35%, #ff5e8a 65%, #c2187a 100%)',
          // Solid top half, widening gaps toward the bottom.
          maskImage:
            'linear-gradient(to bottom, #000 48%, transparent 48%), repeating-linear-gradient(to bottom, #000 0 7%, transparent 7% 10%)',
          maskComposite: 'add',
          WebkitMaskComposite: 'source-over',
        }}
      />

      <SceneSvg fit="none">
        <path d={MOUNTAINS.fill} fill="#16042e" />
        <path d={MOUNTAINS.edge} fill="none" stroke="#ff3cac" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      </SceneSvg>

      {/* Floor: perspective grid racing toward the viewer. */}
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: `${HORIZON}%`,
          bottom: 0,
          overflow: 'hidden',
          background: 'linear-gradient(to bottom, #2a0640, #0b0120)',
        }}
      >
        <SceneSvg fit="none" height={100}>
          <path d={FLOOR_LINES} stroke="rgba(0,229,255,0.65)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        </SceneSvg>
        {ROW_FRAMES.map((frames, row) => (
          <Layer
            key={row}
            sx={{
              willChange: 'transform, opacity',
              animation: `${frames} 0.8s linear infinite`,
            }}
          >
            <Box
              sx={{
                height: 2,
                translate: '0 -1px',
                background: '#ff3cac',
                boxShadow: '0 0 6px rgba(255,60,172,0.8)',
              }}
            />
          </Layer>
        ))}
        {/* Haze where the grid meets the horizon. */}
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(to bottom, rgba(140,29,110,0.95) 0%, rgba(74,13,94,0.5) 14%, transparent 40%)',
          }}
        />
      </Box>

      {/* Horizon glow line. */}
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: `${HORIZON}%`,
          height: 2,
          translate: '0 -1px',
          background: 'linear-gradient(90deg, transparent, #ff7ad9 20%, #fff 50%, #ff7ad9 80%, transparent)',
          boxShadow: '0 0 12px 3px rgba(255,60,172,0.7)',
        }}
      />

      {/* Faint CRT scanline sweeping down. */}
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: '25%',
          background: 'linear-gradient(to bottom, transparent, rgba(255,255,255,0.04), transparent)',
          willChange: 'transform',
          animation: `${scan} 7s linear infinite`,
        }}
      />
    </SceneRoot>
  );
}

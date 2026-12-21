'use client';

import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { useIsMobile } from '@/lib/useIsMobile';
import { seededRandom } from './random';
import { HEIGHT, Layer, SceneRoot, SceneSvg, WIDTH, ridgePath, starPath } from './shared';

interface TreeLayer {
  color: string;
  count: number;
  minHeight: number;
  maxHeight: number;
  ground: number; // y of the ground line
  sway: number; // max lean in degrees
  duration: number; // seconds per gust cycle
  delay: number;
}

// Back to front: lighter (atmospheric haze), shorter and calmer in the distance.
const LAYERS: TreeLayer[] = [
  { color: '#21423b', count: 52, minHeight: 50, maxHeight: 100, ground: 305, sway: 0.7, duration: 9, delay: -2 },
  { color: '#17342e', count: 34, minHeight: 80, maxHeight: 150, ground: 335, sway: 1.3, duration: 7.6, delay: -5 },
  { color: '#0e2420', count: 20, minHeight: 130, maxHeight: 215, ground: 370, sway: 2, duration: 6.6, delay: -1 },
  { color: '#071412', count: 9, minHeight: 190, maxHeight: 290, ground: 404, sway: 2.7, duration: 5.6, delay: -3.5 },
];
// Each layer is split into groups that sway out of phase, so trees don't move in lockstep.
const GROUPS = 3;

// One pine: jagged stacked tiers with drooping branch tips, plus a short trunk.
function pinePath(x: number, ground: number, height: number, random: () => number): string {
  const width = height * (0.3 + random() * 0.1);
  const tiers = 5;
  const trunk = height * 0.07;
  const crown = height - trunk;
  const top = ground - height;
  let path = `M${x - width * 0.04},${ground}h${width * 0.08}v${-trunk - 2}h${-width * 0.08}Z`;
  for (let tier = 0; tier < tiers; tier += 1) {
    const tierTop = top + (tier / (tiers + 0.4)) * crown;
    const tierBottom = top + ((tier + 1.4) / (tiers + 0.4)) * crown;
    const half = (width / 2) * ((tier + 1.4) / (tiers + 0.4));
    const droop = (tierBottom - tierTop) * 0.12;
    path +=
      `M${x},${tierTop}` +
      `L${x + half * 0.55},${tierBottom - droop * 2}L${x + half * 0.45},${tierBottom - droop * 1.6}` +
      `L${x + half},${tierBottom}L${x - half},${tierBottom}` +
      `L${x - half * 0.45},${tierBottom - droop * 1.6}L${x - half * 0.55},${tierBottom - droop * 2}Z`;
  }
  return path;
}

// Per layer: ground band (in group 0) and pines spread over the groups.
function layerPaths(layer: TreeLayer, seed: number): string[] {
  const random = seededRandom(seed);
  const paths = Array.from({ length: GROUPS }, () => '');
  paths[0] = `M-60,${layer.ground}H${WIDTH + 60}V${HEIGHT + 10}H-60Z`;
  for (let i = 0; i < layer.count; i += 1) {
    const x = ((i + random() * 0.85) / layer.count) * (WIDTH + 120) - 60;
    const height = layer.minHeight + random() * (layer.maxHeight - layer.minHeight);
    paths[i % GROUPS] += pinePath(x, layer.ground + 4, height, random);
  }
  return paths;
}

const LAYER_PATHS = LAYERS.map((layer, index) => layerPaths(layer, 11 + index * 7));
const STARS = starPath(seededRandom(77), 70, 170, 1.1);
const MOUNTAINS = ridgePath(seededRandom(5), 285, 65, 14);

// Uneven gust: lean, ease back a little, lean again, settle.
function gust(lean: number) {
  return keyframes({
    '0%, 100%': { transform: 'skewX(0deg)' },
    '30%': { transform: `skewX(${-lean}deg)` },
    '50%': { transform: `skewX(${-lean * 0.4}deg)` },
    '68%': { transform: `skewX(${-lean * 0.85}deg)` },
    '85%': { transform: `skewX(${-lean * 0.2}deg)` },
  });
}
const LAYER_GUSTS = LAYERS.map((layer) => gust(layer.sway));

const fogDrift = keyframes({ from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } });
const rayPulse = keyframes({ '0%, 100%': { opacity: 0.35 }, '50%': { opacity: 0.8 } });
// Wrappers are as wide as the scene, so their own % moves a child across the whole scene.
const across = keyframes({ from: { transform: 'translateX(-6%)' }, to: { transform: 'translateX(106%)' } });
const leafFlutter = keyframes({
  '0%': { transform: 'translateY(0) rotate(0deg)' },
  '25%': { transform: 'translateY(18px) rotate(120deg)' },
  '50%': { transform: 'translateY(-6px) rotate(220deg)' },
  '75%': { transform: 'translateY(26px) rotate(300deg)' },
  '100%': { transform: 'translateY(40px) rotate(400deg)' },
});
const fireflyWander = keyframes({
  '0%, 100%': { transform: 'translate(0, 0)' },
  '25%': { transform: 'translate(18px, -12px)' },
  '50%': { transform: 'translate(6px, -26px)' },
  '75%': { transform: 'translate(-14px, -10px)' },
});
const fireflyGlow = keyframes({ '0%, 100%': { opacity: 0 }, '40%, 60%': { opacity: 1 } });

const LEAVES = (() => {
  const random = seededRandom(42);
  return Array.from({ length: 12 }, () => ({
    top: 10 + random() * 55,
    size: 5 + random() * 5,
    duration: 9 + random() * 8,
    delay: -random() * 17,
    flutter: 2.5 + random() * 2,
    color: random() > 0.5 ? '#7a9a52' : '#b0873e',
  }));
})();

const FIREFLIES = (() => {
  const random = seededRandom(99);
  return Array.from({ length: 16 }, () => ({
    left: random() * 100,
    top: 55 + random() * 38,
    wander: 6 + random() * 6,
    glow: 2.2 + random() * 2.5,
    delay: -random() * 10,
  }));
})();

// Windy pine forest under a full moon: swaying silhouettes, fog, moonbeams, blowing leaves, fireflies.
export function ForestBackground() {
  // Phones draw fewer swaying tree groups, fireflies and leaves to keep scrolling smooth.
  const isMobile = useIsMobile();
  const fireflies = isMobile ? FIREFLIES.slice(0, 8) : FIREFLIES;
  const leaves = isMobile ? LEAVES.slice(0, 6) : LEAVES;
  return (
    <SceneRoot background="linear-gradient(to bottom, #07141d 0%, #0f2a2c 45%, #1d3d36 75%, #2a4a3e 100%)">
      <SceneSvg>
        <path d={STARS} fill="#dfeee6" opacity={0.5} />
      </SceneSvg>

      {/* Moon with halo, upper right. */}
      <Box
        sx={{
          position: 'absolute',
          top: '12%',
          right: '22%',
          width: 'clamp(28px, 4.5%, 72px)',
          aspectRatio: '1',
          borderRadius: '50%',
          background: 'radial-gradient(circle at 40% 38%, #fffbe8 0%, #f1e8c4 55%, #d9cf9f 100%)',
          boxShadow: '0 0 40px 12px rgba(255,244,205,0.28), 0 0 120px 50px rgba(255,244,205,0.10)',
        }}
      />
      {/* Moonbeams fanning down-left, slowly breathing. */}
      <Layer
        sx={{
          background:
            'conic-gradient(from 200deg at 76% 17%, transparent 0deg, rgba(255,244,205,0.07) 8deg, transparent 16deg, rgba(255,244,205,0.05) 26deg, transparent 34deg, rgba(255,244,205,0.06) 46deg, transparent 56deg)',
          willChange: 'opacity',
          animation: `${rayPulse} 9s ease-in-out infinite`,
        }}
      />

      <SceneSvg>
        <path d={MOUNTAINS} fill="#1a3833" />
      </SceneSvg>

      {LAYERS.map((layer, index) =>
        LAYER_PATHS[index].slice(0, isMobile ? 2 : GROUPS).map((path, group) => (
          <Layer
            key={`${index}-${group}`}
            sx={{
              left: '-3%',
              right: '-3%',
              transformOrigin: '50% 100%',
              willChange: 'transform',
              animation: `${LAYER_GUSTS[index]} ${layer.duration + group * 0.7}s ease-in-out ${
                layer.delay - group * 1.4
              }s infinite`,
            }}
          >
            <SceneSvg>
              <path d={path} fill={layer.color} />
            </SceneSvg>
            {index === 1 && group === 0 && (
              // Fog drifting between the middle layers.
              <Box
                sx={{
                  position: 'absolute',
                  left: 0,
                  bottom: '10%',
                  width: '200%',
                  height: '48%',
                  backgroundImage:
                    'radial-gradient(ellipse 30% 45% at 25% 60%, rgba(200,230,220,0.12), transparent 70%), radial-gradient(ellipse 25% 40% at 70% 50%, rgba(200,230,220,0.09), transparent 70%)',
                  backgroundSize: '50% 100%',
                  backgroundRepeat: 'repeat-x',
                  willChange: 'transform',
                  animation: `${fogDrift} 70s linear infinite`,
                }}
              />
            )}
          </Layer>
        )),
      )}

      {fireflies.map((fly, index) => (
        <Box
          key={`fly-${index}`}
          sx={{
            position: 'absolute',
            left: `${fly.left}%`,
            top: `${fly.top}%`,
            willChange: 'transform',
            animation: `${fireflyWander} ${fly.wander}s ease-in-out ${fly.delay}s infinite`,
          }}
        >
          <Box
            sx={{
              width: 4,
              height: 4,
              borderRadius: '50%',
              backgroundColor: '#f4ff9a',
              boxShadow: '0 0 6px 2px rgba(230,255,120,0.75), 0 0 14px 5px rgba(200,255,90,0.3)',
              willChange: 'opacity',
              animation: `${fireflyGlow} ${fly.glow}s ease-in-out ${fly.delay}s infinite`,
            }}
          />
        </Box>
      ))}

      {leaves.map((leaf, index) => (
        <Box
          key={`leaf-${index}`}
          sx={{
            position: 'absolute',
            left: 0,
            top: `${leaf.top}%`,
            width: '100%',
            height: 0,
            willChange: 'transform',
            animation: `${across} ${leaf.duration}s linear ${leaf.delay}s infinite`,
          }}
        >
          <Box
            sx={{
              width: leaf.size * 1.6,
              height: leaf.size,
              borderRadius: '0 100% 0 100%',
              backgroundColor: leaf.color,
              opacity: 0.85,
              willChange: 'transform',
              animation: `${leafFlutter} ${leaf.flutter}s ease-in-out ${leaf.delay}s infinite alternate`,
            }}
          />
        </Box>
      ))}
    </SceneRoot>
  );
}

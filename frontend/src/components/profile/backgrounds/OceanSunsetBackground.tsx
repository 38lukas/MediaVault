'use client';

import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { useIsMobile } from '@/lib/useIsMobile';
import { seededRandom } from './random';
import { HEIGHT, Layer, SceneRoot, SceneSvg, WIDTH, wavePath } from './shared';

// Horizon as % from the top; stretched SVG layers use the same line (scene y = 56% of 400).
const HORIZON = 56;
const HORIZON_Y = (HORIZON / 100) * HEIGHT;

interface Wave {
  base: number;
  amplitude: number;
  waves: number;
  color: string;
  crest: string;
  duration: number;
  bob: number;
}

// Back to front: calmer and paler near the horizon, darker and faster up close.
const WAVES: Wave[] = [
  { base: HORIZON_Y + 14, amplitude: 2, waves: 9, color: '#c4607a', crest: 'rgba(255,210,150,0.5)', duration: 40, bob: 7 },
  { base: HORIZON_Y + 38, amplitude: 4, waves: 7, color: '#8a3f74', crest: 'rgba(255,190,150,0.4)', duration: 28, bob: 6 },
  { base: HORIZON_Y + 72, amplitude: 6, waves: 5, color: '#55306a', crest: 'rgba(255,170,160,0.3)', duration: 19, bob: 5 },
  { base: HORIZON_Y + 118, amplitude: 9, waves: 4, color: '#2b1f4d', crest: 'rgba(230,160,200,0.25)', duration: 13, bob: 4.2 },
  { base: HORIZON_Y + 160, amplitude: 11, waves: 3, color: '#171334', crest: 'rgba(200,150,220,0.2)', duration: 9, bob: 3.6 },
];
const WAVE_PATHS = WAVES.map((wave, index) => {
  const fill = wavePath(wave.base, wave.amplitude, wave.waves, HEIGHT + 10, index);
  // Crest highlight: the same outline without the closing sides and bottom.
  const crest = 'M' + fill.slice(fill.indexOf('L') + 1, fill.lastIndexOf('L'));
  return { fill, crest };
});

// Sun glitter: short horizontal dashes in a column under the sun, widening toward the viewer.
function glitter(seed: number): string {
  const random = seededRandom(seed);
  let path = '';
  for (let i = 0; i < 26; i += 1) {
    const depth = random();
    const y = HORIZON_Y + 4 + depth * 150;
    const spread = 30 + depth * 170;
    const x = WIDTH / 2 + (random() - 0.5) * spread;
    const width = 8 + depth * 40;
    path += `M${(x - width / 2).toFixed(1)},${y.toFixed(1)}h${width.toFixed(1)}v${(1 + depth * 2).toFixed(1)}h${(-width).toFixed(1)}Z`;
  }
  return path;
}
const GLITTER = [31, 37, 41].map(glitter);

const roll = keyframes({ from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } });
const bob = keyframes({ '0%, 100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(3px)' } });
const glow = keyframes({ '0%, 100%': { opacity: 0.75, transform: 'scale(1)' }, '50%': { opacity: 1, transform: 'scale(1.05)' } });
const sparkle = keyframes({ '0%, 100%': { opacity: 0.1 }, '50%': { opacity: 0.9 } });
// Wrappers are as wide as the scene, so their own % moves a child across the whole scene.
const across = keyframes({ from: { transform: 'translateX(-15%)' }, to: { transform: 'translateX(110%)' } });
const flap = keyframes({ '0%, 100%': { transform: 'scaleY(1)' }, '50%': { transform: 'scaleY(-0.6)' } });

const CLOUDS = [
  { top: '14%', width: '34%', height: '7%', duration: 160, delay: -20, opacity: 0.55 },
  { top: '26%', width: '22%', height: '5%', duration: 120, delay: -80, opacity: 0.45 },
  { top: '8%', width: '18%', height: '4%', duration: 200, delay: -140, opacity: 0.35 },
  { top: '34%', width: '28%', height: '4%', duration: 140, delay: -50, opacity: 0.4 },
];

const BIRDS = [
  { top: '20%', duration: 34, delay: -6, size: 18 },
  { top: '24%', duration: 34, delay: -7.2, size: 14 },
  { top: '17%', duration: 41, delay: -25, size: 16 },
];

// Sunset over the sea: glowing sun on the horizon, rolling waves, glitter, drifting clouds, birds.
export function OceanSunsetBackground() {
  // Phones draw fewer clouds, birds and glitter layers.
  const isMobile = useIsMobile();
  return (
    <SceneRoot
      background={`linear-gradient(to bottom, #1a1440 0%, #47215f 22%, #a23d6b 38%, #f07a52 49%, #ffc874 ${HORIZON}%, #e9905e ${HORIZON}%, #171334 100%)`}
    >
      {CLOUDS.slice(0, isMobile ? Math.ceil(CLOUDS.length / 2) : undefined).map((cloud, index) => (
        <Box
          key={`cloud-${index}`}
          sx={{
            position: 'absolute',
            left: 0,
            top: cloud.top,
            width: '100%',
            height: cloud.height,
            willChange: 'transform',
            animation: `${across} ${cloud.duration}s linear ${cloud.delay}s infinite`,
          }}
        >
          <Box
            sx={{
              width: cloud.width,
              height: '100%',
              borderRadius: '50%',
              background: 'radial-gradient(ellipse at 50% 70%, rgba(255,190,170,0.9), rgba(200,110,150,0.5) 55%, transparent 72%)',
              filter: 'blur(4px)',
              opacity: cloud.opacity,
            }}
          />
        </Box>
      ))}

      {/* Sun: halo plus disc, centred on the horizon; the sea covers the lower half. */}
      <Box
        sx={{
          position: 'absolute',
          left: '50%',
          top: `${HORIZON}%`,
          width: 'clamp(140px, 40%, 640px)',
          aspectRatio: '1',
          translate: '-50% -50%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,220,140,0.55) 0%, rgba(255,150,90,0.2) 35%, transparent 65%)',
          willChange: 'transform, opacity',
          animation: `${glow} 7s ease-in-out infinite`,
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          left: '50%',
          top: `${HORIZON}%`,
          width: 'clamp(50px, 11%, 170px)',
          aspectRatio: '1',
          translate: '-50% -38%',
          borderRadius: '50%',
          background: 'radial-gradient(circle at 50% 40%, #fffbe0 0%, #ffe08a 45%, #ffa552 100%)',
          boxShadow: '0 0 40px 10px rgba(255,200,120,0.45)',
        }}
      />

      {BIRDS.slice(0, isMobile ? Math.ceil(BIRDS.length / 2) : undefined).map((bird, index) => (
        <Box
          key={`bird-${index}`}
          sx={{
            position: 'absolute',
            left: 0,
            top: bird.top,
            width: '100%',
            height: 0,
            willChange: 'transform',
            animation: `${across} ${bird.duration}s linear ${bird.delay}s infinite`,
          }}
        >
          <Box
            component="svg"
            viewBox="0 0 20 8"
            sx={{
              width: bird.size,
              height: bird.size * 0.4,
              overflow: 'visible',
              willChange: 'transform',
              animation: `${flap} ${0.5 + index * 0.08}s ease-in-out infinite`,
            }}
          >
            <path d="M0,6 Q5,0 10,6 Q15,0 20,6" fill="none" stroke="#2a1530" strokeWidth={1.6} strokeLinecap="round" />
          </Box>
        </Box>
      ))}

      {/* Sea body below the horizon. */}
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: `${HORIZON}%`,
          bottom: 0,
          background: 'linear-gradient(to bottom, #f2a46a 0%, #b8577a 22%, #4d2a63 55%, #171334 100%)',
        }}
      />

      {WAVES.map((wave, index) => (
        <Layer
          key={`wave-${index}`}
          sx={{ willChange: 'transform', animation: `${bob} ${wave.bob}s ease-in-out ${-index}s infinite` }}
        >
          <Box
            sx={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: '200%',
              willChange: 'transform',
              animation: `${roll} ${wave.duration}s linear infinite`,
            }}
          >
            <svg
              viewBox={`0 0 ${WIDTH * 2} ${HEIGHT}`}
              preserveAspectRatio="none"
              width="100%"
              height="100%"
              style={{ position: 'absolute', inset: 0, display: 'block' }}
            >
              <path d={WAVE_PATHS[index].fill} fill={wave.color} />
              <path
                d={WAVE_PATHS[index].crest}
                fill="none"
                stroke={wave.crest}
                strokeWidth={1.2}
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </Box>
        </Layer>
      ))}

      {GLITTER.slice(0, isMobile ? 2 : undefined).map((path, index) => (
        <Layer
          key={`glitter-${index}`}
          sx={{
            mixBlendMode: 'screen',
            willChange: 'opacity',
            animation: `${sparkle} ${1.6 + index * 0.7}s ease-in-out ${-index * 0.5}s infinite`,
          }}
        >
          <SceneSvg fit="none">
            <path d={path} fill="#ffe3a0" />
          </SceneSvg>
        </Layer>
      ))}
    </SceneRoot>
  );
}

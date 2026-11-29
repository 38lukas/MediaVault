'use client';

import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { seededRandom } from './random';
import { HEIGHT, Layer, SceneRoot, SceneSvg, WIDTH } from './shared';

interface Skyline {
  body: string;
  // Lit windows grouped by colour; the flicker groups switch on and off.
  warm: string;
  cool: string;
  flicker: string[];
  antennas: string;
  beacons: string; // red lights on antenna tips
  sign: { x: number; y: number }; // spot for the neon sign on a tall, wide tower
}

// Rectangular towers with window grids; front towers are taller and have more lit windows.
function skyline(seed: number, minWidth: number, maxWidth: number, minHeight: number, maxHeight: number, litChance: number): Skyline {
  const random = seededRandom(seed);
  let body = '';
  let warm = '';
  let cool = '';
  let antennas = '';
  let beacons = '';
  let sign: { x: number; y: number } | null = null;
  const flicker = ['', '', ''];
  let x = -30;
  while (x < WIDTH + 30) {
    const width = minWidth + random() * (maxWidth - minWidth);
    const height = minHeight + random() * (maxHeight - minHeight);
    const top = HEIGHT - height;
    body += `M${x},${HEIGHT}V${top}H${x + width}V${HEIGHT}Z`;
    if (random() > 0.6) {
      // Stepped crown or antenna.
      const crown = width * (0.3 + random() * 0.3);
      body += `M${x + (width - crown) / 2},${top}v-${8 + random() * 14}h${crown}V${top}Z`;
      if (random() > 0.5) {
        const tip = top - 32 - random() * 22;
        antennas += `M${x + width / 2},${top - 20}V${tip}`;
        beacons += `M${x + width / 2 - 1.5},${tip - 3}h3v3h-3Z`;
      }
    }
    if (!sign && width >= 85 && top < 260 && x > WIDTH * 0.55 && x < WIDTH * 0.9) {
      sign = { x: x + (width - 44) / 2, y: top + 18 };
    }
    const cols = Math.max(2, Math.floor((width - 8) / 11));
    const rows = Math.floor((height - 14) / 15);
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const roll = random();
        if (roll > litChance) continue;
        const wx = x + 6 + col * 11;
        const wy = top + 10 + row * 15;
        const rect = `M${wx.toFixed(1)},${wy}h5v7h-5Z`;
        if (roll < litChance * 0.06) flicker[Math.floor(random() * 3)] += rect;
        else if (roll < litChance * 0.72) warm += rect;
        else cool += rect;
      }
    }
    x += width + 2 + random() * 10;
  }
  return { body, warm, cool, flicker, antennas, beacons, sign: sign ?? { x: WIDTH * 0.72, y: 200 } };
}

const BACK = skyline(7, 40, 90, 150, 290, 0.14);
const FRONT = skyline(15, 60, 140, 90, 250, 0.24);

// Rain streaks in two stacked copies of the scene (0–400 and 400–800), so sliding by half loops.
function rain(seed: number, count: number, minLength: number, maxLength: number): string {
  const random = seededRandom(seed);
  let path = '';
  for (let i = 0; i < count; i += 1) {
    const x = random() * WIDTH;
    const y = random() * HEIGHT;
    const length = minLength + random() * (maxLength - minLength);
    path += `M${x.toFixed(1)},${y.toFixed(1)}v${length.toFixed(1)}M${x.toFixed(1)},${(y + HEIGHT).toFixed(1)}v${length.toFixed(1)}`;
  }
  return path;
}
const RAIN_FAR = rain(3, 160, 10, 18);
const RAIN_NEAR = rain(9, 70, 22, 38);

const fall = keyframes({ from: { transform: 'translateY(-50%)' }, to: { transform: 'translateY(0)' } });
const cloudDrift = keyframes({ from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } });
// Windows switching on and off at different moments.
const flickerKeys = [
  keyframes({ '0%, 38%': { opacity: 1 }, '40%, 71%': { opacity: 0 }, '73%, 100%': { opacity: 1 } }),
  keyframes({ '0%, 20%': { opacity: 0 }, '22%, 64%': { opacity: 1 }, '66%, 100%': { opacity: 0 } }),
  keyframes({ '0%, 55%': { opacity: 1 }, '57%, 83%': { opacity: 0 }, '85%, 100%': { opacity: 1 } }),
];
// Neon sign hum with an occasional stutter.
const neon = keyframes({
  '0%, 18%, 22%, 61%, 63%, 100%': { opacity: 1 },
  '20%, 62%': { opacity: 0.35 },
});
// Lightning: long calm, then a double flash.
const lightning = keyframes({
  '0%, 90%, 100%': { opacity: 0 },
  '91%': { opacity: 0.55 },
  '92%': { opacity: 0.05 },
  '93.5%': { opacity: 0.35 },
  '95%': { opacity: 0 },
});

// Rainy city at night: layered skyline with flickering windows, a neon sign, rain and lightning.
export function CityRainBackground() {
  return (
    <SceneRoot background="linear-gradient(to bottom, #05070f 0%, #0d1428 45%, #1c2240 80%, #2b2440 100%)">
      {/* Low clouds lit by the city, drifting. */}
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: '200%',
          height: '55%',
          backgroundImage:
            'radial-gradient(ellipse 22% 60% at 20% 30%, rgba(120,130,170,0.18), transparent 70%), radial-gradient(ellipse 28% 50% at 62% 15%, rgba(150,120,170,0.14), transparent 70%), radial-gradient(ellipse 18% 55% at 88% 40%, rgba(110,130,170,0.16), transparent 70%)',
          backgroundSize: '50% 100%',
          backgroundRepeat: 'repeat-x',
          willChange: 'transform',
          animation: `${cloudDrift} 90s linear infinite`,
        }}
      />
      {/* Light pollution glow above the street. */}
      <Layer
        sx={{
          background: 'radial-gradient(ellipse 70% 45% at 50% 100%, rgba(255,140,90,0.22), transparent 70%)',
        }}
      />

      <SceneSvg>
        <path d={BACK.body} fill="#141b31" />
        <path d={BACK.warm} fill="#e8b866" opacity={0.35} />
        <path d={BACK.cool} fill="#7fb4ff" opacity={0.3} />
      </SceneSvg>
      {/* Far rain sits between the skyline layers for depth. */}
      <Layer sx={{ transform: 'skewX(-10deg)', left: '-10%', right: '-10%' }}>
        <Box
          sx={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: '200%',
            willChange: 'transform',
            animation: `${fall} 0.9s linear infinite`,
          }}
        >
          <SceneSvg fit="none" height={HEIGHT * 2}>
            <path d={RAIN_FAR} stroke="rgba(170,190,240,0.28)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          </SceneSvg>
        </Box>
      </Layer>

      <SceneSvg>
        <path d={FRONT.antennas} stroke="#090c17" strokeWidth={2} />
        <path d={FRONT.body} fill="#090c17" />
        <path d={FRONT.warm} fill="#ffcf70" opacity={0.8} />
        <path d={FRONT.cool} fill="#8fd8ff" opacity={0.65} />
        <path d={FRONT.beacons} fill="#ff4d4d" />
      </SceneSvg>
      {FRONT.flicker.map((windows, index) => (
        <Layer
          key={`fl-${index}`}
          sx={{
            willChange: 'opacity',
            animation: `${flickerKeys[index]} ${7 + index * 3}s steps(1, end) ${-index * 2}s infinite`,
          }}
        >
          <SceneSvg>
            <path d={windows} fill="#ffe08a" />
          </SceneSvg>
        </Layer>
      ))}

      {/* Neon sign on a front tower. */}
      <Layer sx={{ willChange: 'opacity', animation: `${neon} 5s linear infinite` }}>
        <SceneSvg>
          <g transform={`translate(${FRONT.sign.x} ${FRONT.sign.y})`}>
            {/* Cocktail glass in a rounded frame. */}
            <rect width={44} height={48} rx={6} fill="#12061a" stroke="rgba(255,60,172,0.35)" strokeWidth={8} />
            <rect width={44} height={48} rx={6} fill="none" stroke="#ff5cc0" strokeWidth={2} />
            <path d="M10,12h24l-12,14zM22,26v12M15,38h14" stroke="#7ff3ff" strokeWidth={2} fill="none" strokeLinejoin="round" />
            <circle cx={30} cy={10} r={3} fill="none" stroke="#ffe066" strokeWidth={1.6} />
          </g>
        </SceneSvg>
      </Layer>

      {/* Near rain over everything. */}
      <Layer sx={{ transform: 'skewX(-14deg)', left: '-10%', right: '-10%' }}>
        <Box
          sx={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: '200%',
            willChange: 'transform',
            animation: `${fall} 0.55s linear infinite`,
          }}
        >
          <SceneSvg fit="none" height={HEIGHT * 2}>
            <path d={RAIN_NEAR} stroke="rgba(200,215,255,0.45)" strokeWidth={1.3} vectorEffect="non-scaling-stroke" />
          </SceneSvg>
        </Box>
      </Layer>

      <Layer
        sx={{
          background: 'radial-gradient(ellipse 80% 90% at 30% 0%, rgba(200,215,255,1), rgba(160,180,255,0.6) 60%, transparent)',
          willChange: 'opacity',
          animation: `${lightning} 13s linear -4s infinite`,
        }}
      />
    </SceneRoot>
  );
}

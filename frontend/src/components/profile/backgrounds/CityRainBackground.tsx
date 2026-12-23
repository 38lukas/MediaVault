'use client';

import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { useIsMobile } from '@/lib/useIsMobile';
import { seededRandom } from './random';
import { HEIGHT, Layer, SceneRoot, SceneSvg, WIDTH } from './shared';

const PINK = '#ff2a6d';
const CYAN = '#05d9e8';
const AMBER = '#ffb347';

interface Tower {
  x: number;
  top: number;
  width: number;
}

interface Skyline {
  body: string;
  windows: [string, string, string]; // pink, cyan, amber
  flicker: [string, string, string];
  roofs: string; // top edges, for neon rim light
  antennas: string;
  beacons: string;
  towers: Tower[];
}

interface SkylineSpec {
  seed: number;
  minWidth: number;
  maxWidth: number;
  minHeight: number;
  maxHeight: number;
  lit: number; // share of lit windows
  gap: number;
}

// Towers with window grids, stepped crowns and antennas. Window colours: mostly cyan/pink, some amber.
function skyline(spec: SkylineSpec): Skyline {
  const random = seededRandom(spec.seed);
  let body = '';
  let roofs = '';
  let antennas = '';
  let beacons = '';
  const windows: [string, string, string] = ['', '', ''];
  const flicker: [string, string, string] = ['', '', ''];
  const towers: Tower[] = [];
  let x = -30;
  while (x < WIDTH + 30) {
    const width = spec.minWidth + random() * (spec.maxWidth - spec.minWidth);
    const height = spec.minHeight + random() * (spec.maxHeight - spec.minHeight);
    const top = HEIGHT - height;
    body += `M${x},${HEIGHT}V${top}H${x + width}V${HEIGHT}Z`;
    roofs += `M${x},${top}H${x + width}`;
    towers.push({ x, top, width });
    if (random() > 0.55) {
      const crown = width * (0.3 + random() * 0.35);
      const crownTop = top - 8 - random() * 16;
      const left = x + (width - crown) / 2;
      body += `M${left},${top}V${crownTop}H${left + crown}V${top}Z`;
      roofs += `M${left},${crownTop}H${left + crown}`;
      if (random() > 0.4) {
        const tip = crownTop - 14 - random() * 26;
        antennas += `M${x + width / 2},${crownTop}V${tip}`;
        beacons += `M${x + width / 2 - 1.5},${tip - 3}h3v3h-3Z`;
      }
    }
    const cols = Math.max(2, Math.floor((width - 8) / 10));
    const rows = Math.floor((height - 14) / 13);
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const roll = random();
        if (roll > spec.lit) continue;
        const rect = `M${(x + 5 + col * 10).toFixed(1)},${top + 9 + row * 13}h5v6h-5Z`;
        const pick = random();
        const colour = pick < 0.42 ? 1 : pick < 0.78 ? 0 : 2;
        if (roll < spec.lit * 0.07) flicker[colour] += rect;
        else windows[colour] += rect;
      }
    }
    x += width + spec.gap * random();
  }
  return { body, windows, flicker, roofs, antennas, beacons, towers };
}

const BACK = skyline({ seed: 7, minWidth: 30, maxWidth: 70, minHeight: 190, maxHeight: 340, lit: 0.08, gap: 14 });
const MID = skyline({ seed: 15, minWidth: 55, maxWidth: 110, minHeight: 150, maxHeight: 270, lit: 0.14, gap: 18 });
const FRONT = skyline({ seed: 23, minWidth: 70, maxWidth: 150, minHeight: 70, maxHeight: 170, lit: 0.22, gap: 6 });

// Holographic billboards on mid towers: tall vertical banners and a few wide screens.
const BILLBOARDS = (() => {
  const random = seededRandom(41);
  const tall: { x: number; y: number; w: number; h: number }[] = [];
  const wide: { x: number; y: number; w: number; h: number }[] = [];
  MID.towers.forEach((tower, index) => {
    if (tower.top > 300 || tower.width < 60) return;
    if (index % 3 === 0) {
      tall.push({ x: tower.x + tower.width * 0.12, y: tower.top + 18, w: 16, h: 60 + random() * 40 });
    } else if (index % 3 === 1 && wide.length < 3) {
      wide.push({ x: tower.x + tower.width * 0.12, y: tower.top + 24, w: tower.width * 0.76, h: 30 });
    }
  });
  return { tall, wide };
})();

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
const RAIN_FAR = rain(3, 70, 9, 16);
const RAIN_NEAR = rain(9, 16, 18, 30);

const fall = keyframes({ from: { transform: 'translateY(-50%)' }, to: { transform: 'translateY(0)' } });
const drift = keyframes({ from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } });
const sweep = keyframes({ '0%, 100%': { transform: 'rotate(-28deg)' }, '50%': { transform: 'rotate(22deg)' } });
const crossfade = keyframes({ '0%, 40%': { opacity: 1 }, '50%, 90%': { opacity: 0 }, '100%': { opacity: 1 } });
const flickerKeys = [
  keyframes({ '0%, 38%': { opacity: 1 }, '40%, 71%': { opacity: 0 }, '73%, 100%': { opacity: 1 } }),
  keyframes({ '0%, 20%': { opacity: 0 }, '22%, 64%': { opacity: 1 }, '66%, 100%': { opacity: 0 } }),
  keyframes({ '0%, 55%': { opacity: 1 }, '57%, 83%': { opacity: 0 }, '85%, 100%': { opacity: 1 } }),
];
// Neon hum with a stutter.
const hum = keyframes({ '0%, 17%, 21%, 60%, 64%, 100%': { opacity: 1 }, '19%, 62%': { opacity: 0.4 } });
const shimmer = keyframes({ '0%, 100%': { opacity: 0.55 }, '50%': { opacity: 0.9 } });
// Wrappers are as wide as the scene, so their own % moves a child across it.
const flyRight = keyframes({ from: { transform: 'translateX(-10%)' }, to: { transform: 'translateX(110%)' } });
const flyLeft = keyframes({ from: { transform: 'translateX(110%)' }, to: { transform: 'translateX(-10%)' } });

const CARS = [
  { top: '24%', duration: 9, delay: -2, right: true, color: '#e8fbff' },
  { top: '31%', duration: 13, delay: -7, right: false, color: PINK },
  { top: '42%', duration: 7, delay: -4, right: true, color: CYAN },
  { top: '18%', duration: 16, delay: -11, right: false, color: AMBER },
  { top: '36%', duration: 11, delay: -1, right: true, color: '#e8fbff' },
];

const SEARCHLIGHTS = [
  { left: '18%', duration: 11, delay: 0, color: 'rgba(5,217,232,0.32)' },
  { left: '74%', duration: 14, delay: -6, color: 'rgba(255,42,109,0.28)' },
];

// Windows of one skyline: steady colours plus three flickering groups.
function SkylineWindows({ skyline: city, opacity }: { skyline: Skyline; opacity: number }) {
  return (
    <>
      <SceneSvg>
        <path d={city.windows[0]} fill={PINK} opacity={opacity} />
        <path d={city.windows[1]} fill={CYAN} opacity={opacity} />
        <path d={city.windows[2]} fill={AMBER} opacity={opacity * 0.9} />
      </SceneSvg>
      {city.flicker.map((windows, index) => (
        <Layer
          key={index}
          sx={{
            willChange: 'opacity',
            animation: `${flickerKeys[index]} ${6 + index * 3}s steps(1, end) ${-index * 2}s infinite`,
          }}
        >
          <SceneSvg>
            <path d={windows} fill={[PINK, CYAN, AMBER][index]} />
          </SceneSvg>
        </Layer>
      ))}
    </>
  );
}

// One holographic layer for all billboards in a single colour scheme.
function Billboards({ main, accent }: { main: string; accent: string }) {
  return (
    <SceneSvg>
      {BILLBOARDS.tall.map((board, index) => (
        <g key={`t-${index}`}>
          <rect x={board.x - 2} y={board.y - 2} width={board.w + 4} height={board.h + 4} fill="none" stroke={main} strokeOpacity={0.35} strokeWidth={5} />
          <rect x={board.x} y={board.y} width={board.w} height={board.h} fill={main} fillOpacity={0.22} stroke={main} strokeWidth={1.5} />
          {Array.from({ length: Math.floor(board.h / 12) }, (_, glyph) => (
            // Abstract glyph bars instead of readable text.
            <rect key={glyph} x={board.x + 4} y={board.y + 5 + glyph * 12} width={board.w - 8 - (glyph % 3) * 2} height={6} fill={glyph % 2 ? accent : main} />
          ))}
        </g>
      ))}
      {BILLBOARDS.wide.map((board, index) => (
        <g key={`w-${index}`}>
          <rect x={board.x - 2} y={board.y - 2} width={board.w + 4} height={board.h + 4} fill="none" stroke={main} strokeOpacity={0.35} strokeWidth={5} />
          <rect x={board.x} y={board.y} width={board.w} height={board.h} fill={main} fillOpacity={0.18} stroke={main} strokeWidth={1.5} />
          <circle cx={board.x + 15} cy={board.y + board.h / 2} r={9} fill="none" stroke={accent} strokeWidth={2} />
          <rect x={board.x + 30} y={board.y + 8} width={board.w * 0.45} height={4} fill={accent} />
          <rect x={board.x + 30} y={board.y + 17} width={board.w * 0.3} height={4} fill={main} />
          {/* Scan lines. */}
          {Array.from({ length: 7 }, (_, line) => (
            <rect key={line} x={board.x} y={board.y + line * 4.5} width={board.w} height={1} fill="#000" fillOpacity={0.25} />
          ))}
        </g>
      ))}
    </SceneSvg>
  );
}

// Cyberpunk city at night: neon haze, sweeping searchlights, holographic billboards,
// flying cars, flickering windows, neon-rimmed rooftops, a light drizzle and a wet street glow.
export function CityRainBackground() {
  // Phones draw fewer cars and skip the near-rain layer.
  const isMobile = useIsMobile();
  return (
    <SceneRoot background="linear-gradient(to bottom, #050110 0%, #14052a 38%, #33093f 68%, #5a1150 88%, #2a0a2e 100%)">
      {SEARCHLIGHTS.map((light, index) => (
        <Box
          key={`sl-${index}`}
          sx={{
            position: 'absolute',
            left: light.left,
            bottom: '20%',
            width: 'clamp(30px, 6%, 90px)',
            height: '120%',
            translate: '-50% 0',
            transformOrigin: '50% 100%',
            background: `linear-gradient(to top, ${light.color}, transparent 90%)`,
            clipPath: 'polygon(42% 100%, 58% 100%, 100% 0, 0 0)',
            mixBlendMode: 'screen',
            willChange: 'transform',
            animation: `${sweep} ${light.duration}s ease-in-out ${light.delay}s infinite`,
          }}
        />
      ))}

      <SceneSvg>
        <path d={BACK.body} fill="#1b0b33" />
        <path d={BACK.antennas} stroke="#1b0b33" strokeWidth={2} />
        <path d={BACK.roofs} stroke={PINK} strokeOpacity={0.35} strokeWidth={1} />
      </SceneSvg>
      <SkylineWindows skyline={BACK} opacity={0.35} />

      {/* Neon haze drifting between back and mid towers. */}
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          top: '35%',
          width: '200%',
          height: '45%',
          backgroundImage:
            'radial-gradient(ellipse 22% 50% at 20% 50%, rgba(255,42,109,0.16), transparent 70%), radial-gradient(ellipse 26% 45% at 65% 60%, rgba(5,217,232,0.12), transparent 70%)',
          backgroundSize: '50% 100%',
          backgroundRepeat: 'repeat-x',
          willChange: 'transform',
          animation: `${drift} 80s linear infinite`,
        }}
      />

      <SceneSvg>
        <path d={MID.body} fill="#110722" />
        <path d={MID.antennas} stroke="#110722" strokeWidth={2} />
        <path d={MID.roofs} stroke={CYAN} strokeOpacity={0.55} strokeWidth={1.2} />
      </SceneSvg>
      <SkylineWindows skyline={MID} opacity={0.6} />
      {/* Holograms crossfade between pink and cyan. */}
      <Layer sx={{ willChange: 'opacity', animation: `${crossfade} 7s ease-in-out infinite` }}>
        <Billboards main={PINK} accent={CYAN} />
      </Layer>
      <Layer sx={{ willChange: 'opacity', animation: `${crossfade} 7s ease-in-out -3.5s infinite` }}>
        <Billboards main={CYAN} accent={PINK} />
      </Layer>

      {CARS.slice(0, isMobile ? 3 : undefined).map((car, index) => (
        <Box
          key={`car-${index}`}
          sx={{
            position: 'absolute',
            left: 0,
            top: car.top,
            width: '100%',
            height: 0,
            willChange: 'transform',
            animation: `${car.right ? flyRight : flyLeft} ${car.duration}s linear ${car.delay}s infinite`,
          }}
        >
          <Box
            sx={{
              width: 'clamp(30px, 5%, 70px)',
              height: 2,
              borderRadius: 2,
              transform: car.right ? 'none' : 'scaleX(-1)',
              background: `linear-gradient(90deg, transparent, ${car.color})`,
              boxShadow: `0 0 6px ${car.color}`,
            }}
          />
        </Box>
      ))}

      <Layer sx={{ transform: 'skewX(-10deg)', left: '-10%', right: '-10%' }}>
        <Box sx={{ position: 'absolute', left: 0, right: 0, top: 0, height: '200%', willChange: 'transform', animation: `${fall} 1.7s linear infinite` }}>
          <SceneSvg fit="none" height={HEIGHT * 2}>
            <path d={RAIN_FAR} stroke="rgba(190,170,255,0.2)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          </SceneSvg>
        </Box>
      </Layer>

      <SceneSvg>
        <path d={FRONT.antennas} stroke="#06030c" strokeWidth={2} />
        <path d={FRONT.body} fill="#06030c" />
        <path d={FRONT.beacons} fill={PINK} />
      </SceneSvg>
      <SkylineWindows skyline={FRONT} opacity={0.85} />
      <Layer sx={{ willChange: 'opacity', animation: `${hum} 4s linear infinite` }}>
        <SceneSvg>
          <path d={FRONT.roofs} stroke={PINK} strokeOpacity={0.35} strokeWidth={5} />
          <path d={FRONT.roofs} stroke={PINK} strokeWidth={1.4} />
        </SceneSvg>
      </Layer>

      {/* Wet street: blurred neon reflections at the bottom edge. */}
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: '10%',
          background: `repeating-linear-gradient(90deg, ${PINK}55 0 3%, transparent 3% 7%, ${CYAN}44 7% 9%, transparent 9% 14%)`,
          filter: 'blur(3px)',
          maskImage: 'linear-gradient(to top, #000, transparent)',
          willChange: 'opacity',
          animation: `${shimmer} 3s ease-in-out infinite`,
        }}
      />

      {!isMobile && (
        <Layer sx={{ transform: 'skewX(-14deg)', left: '-10%', right: '-10%' }}>
          <Box sx={{ position: 'absolute', left: 0, right: 0, top: 0, height: '200%', willChange: 'transform', animation: `${fall} 1.15s linear infinite` }}>
            <SceneSvg fit="none" height={HEIGHT * 2}>
              <path d={RAIN_NEAR} stroke="rgba(220,200,255,0.24)" strokeWidth={1.3} vectorEffect="non-scaling-stroke" />
            </SceneSvg>
          </Box>
        </Layer>
      )}
    </SceneRoot>
  );
}

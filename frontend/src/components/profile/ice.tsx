import { seededRandom } from './backgrounds/random';

type Point = [number, number];
const f = (value: number) => value.toFixed(2);

interface SnowflakeShape {
  lines: string;
  plates: string;
}

// Six-armed snowflake centred on 0,0 with radius 10. Every seed grows a different one, in four families:
// feathery fern, star with plates, wide dendrite and ringed needle.
export function snowflake(seed: number): SnowflakeShape {
  const random = seededRandom(seed * 101 + 7);
  const family = seed % 4;
  const twigs: Point[] = [];
  const count = [4, 2, 3, 3][family];
  for (let i = 0; i < count; i += 1) {
    const at = [2.2, 4.6, 3, 5.6][family] + (i + random() * 0.5) * ([7, 4.4, 5.8, 3.6][family] / count);
    const envelope = [3.4 * (1 - at / 11), 2.4, 3.9 * Math.sin((at / 10) * Math.PI), 1.5][family];
    twigs.push([at, envelope * (0.75 + random() * 0.5)]);
  }
  const hexagons = [[], [2.6 + random()], [1.5 + random()], [2 + random() * 0.6, 4 + random()]][family];
  const tipPlate = family === 1 ? 1.5 + random() * 0.7 : family === 3 ? 0.9 : 0;
  let lines = '';
  let plates = '';
  for (let arm = 0; arm < 6; arm += 1) {
    const angle = (arm * Math.PI) / 3 - Math.PI / 2;
    const at = (x: number, y: number) =>
      `${f(x * Math.cos(angle) - y * Math.sin(angle))},${f(x * Math.sin(angle) + y * Math.cos(angle))}`;
    lines += `M0,0L${at(10 - tipPlate, 0)}`;
    for (const [x, length] of twigs) {
      // Real twigs leave the arm at 60 degrees.
      lines += `M${at(x + length * 0.5, length * 0.866)}L${at(x, 0)}L${at(x + length * 0.5, -length * 0.866)}`;
      if (family === 2 && length > 2.4) {
        for (const side of [-1, 1]) {
          const y = side * length * 0.5;
          lines += `M${at(x + length * 0.29 + 1.2, y)}L${at(x + length * 0.29, y)}`;
        }
      }
    }
    if (tipPlate > 0) {
      plates += `M${at(10, 0)}L${at(10 - tipPlate, tipPlate * 0.6)}L${at(10 - tipPlate * 2, 0)}L${at(10 - tipPlate, -tipPlate * 0.6)}Z`;
    }
  }
  for (const radius of hexagons) {
    const corners = Array.from({ length: 6 }, (_, i) => {
      const angle = (i * Math.PI) / 3 - Math.PI / 2;
      return `${f(radius * Math.cos(angle))},${f(radius * Math.sin(angle))}`;
    });
    plates += `M${corners.join('L')}Z`;
  }
  return { lines, plates };
}

export function Snowflake({ shape, stroke }: { shape: SnowflakeShape; stroke: number }) {
  return (
    <svg viewBox="-11 -11 22 22" width="100%" height="100%" style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <radialGradient id="ice-flake" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="10">
          <stop offset="0" stopColor="#8fe2ff" />
          <stop offset="0.55" stopColor="#e2f9ff" />
          <stop offset="1" stopColor="#ffffff" />
        </radialGradient>
      </defs>
      <g stroke="url(#ice-flake)" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
        <path d={shape.plates} fill="#bdf0ff" fillOpacity={0.35} strokeWidth={stroke * 0.7} />
        <path d={shape.lines} fill="none" />
      </g>
    </svg>
  );
}

// Frost fern growing from 0,0: every branch carries smaller ones at 60 degrees. Stems: [angle, length].
export function frostPath(seed: number, stems: Point[], smallest: number): string {
  const random = seededRandom(seed);
  let path = '';
  const grow = (x: number, y: number, angle: number, length: number, depth: number) => {
    path += `M${f(x)},${f(y)}L${f(x + Math.cos(angle) * length)},${f(y + Math.sin(angle) * length)}`;
    if (depth === 0) return;
    const twigs = depth === 2 ? 9 : 5;
    for (let i = 1; i <= twigs; i += 1) {
      const part = i / (twigs + 1);
      const size = length * (1 - part) * (0.42 + random() * 0.14);
      // Tiny twigs at the tips would run together into a blob.
      if (size < smallest) continue;
      for (const side of [-1, 1]) {
        grow(x + Math.cos(angle) * length * part, y + Math.sin(angle) * length * part, angle + (side * Math.PI) / 3, size, depth - 1);
      }
    }
  };
  stems.forEach(([angle, length]) => grow(0, 0, angle, length, 2));
  return path;
}

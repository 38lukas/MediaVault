import { snowflake } from '@/components/profile/ice';
import type { ProfileBackgroundId } from '@/types/profile';

export type ParticleTheme = Exclude<ProfileBackgroundId, 'none'>;

export interface Stage {
  width: number;
  height: number;
  // Below 1 in the small settings previews.
  unit: number;
}
// Moves everything by dt seconds and draws it; the canvas is already cleared.
type Painter = (ctx: CanvasRenderingContext2D, time: number, dt: number) => void;

const TAU = Math.PI * 2;
const between = (from: number, to: number) => from + Math.random() * (to - from);
const pick = <T,>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)];
// Keeps a value inside -margin..size+margin by entering again on the other side.
const wrap = (value: number, size: number, margin: number) => {
  const span = size + margin * 2;
  return ((((value + margin) % span) + span) % span) - margin;
};

// Amount per million pixels, so phones get fewer and big screens are not empty.
function many<T>(stage: Stage, density: number, least: number, create: (index: number) => T): T[] {
  return Array.from({ length: Math.max(least, Math.round((density * stage.width * stage.height) / 1e6)) }, (_, i) => create(i));
}

// Shapes are drawn once and then only copied, which is what keeps the page smooth.
function sprite(draw: (ctx: CanvasRenderingContext2D) => void, size = 64): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(size / 2, size / 2);
    ctx.scale(size / 2, size / 2);
    draw(ctx);
  }
  return canvas;
}
function disc(stops: [number, string][]) {
  return sprite((ctx) => {
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    stops.forEach(([at, color]) => gradient.addColorStop(at, color));
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
  });
}
// Bright centre with a soft halo; color as "r,g,b".
const glow = (color: string) =>
  disc([[0, 'rgba(255,255,255,1)'], [0.12, `rgba(${color},0.95)`], [0.35, `rgba(${color},0.28)`], [1, `rgba(${color},0)`]]);

function stamp(ctx: CanvasRenderingContext2D, image: HTMLCanvasElement, x: number, y: number, size: number, alpha: number, angle = 0) {
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha;
  if (angle === 0) {
    ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(image, -size / 2, -size / 2, size, size);
  ctx.restore();
}

// Rare visitor (car, gull, shooting star): appears, crosses the page, then a pause follows.
function visitor<T extends { x: number }>(
  first: number,
  pause: [number, number],
  create: () => T,
  gone: (item: T) => boolean,
  paint: (ctx: CanvasRenderingContext2D, item: T, dt: number, time: number) => void,
): Painter {
  let item: T | null = null;
  let wait = first;
  return (ctx, time, dt) => {
    if (!item) {
      wait -= dt;
      if (wait > 0) return;
      item = create();
    }
    paint(ctx, item, dt, time);
    if (gone(item)) {
      item = null;
      wait = between(...pause);
    }
  };
}

// Line that fades out towards its tail.
function streak(ctx: CanvasRenderingContext2D, x: number, y: number, tailX: number, tailY: number, color: string, width: number, alpha: number) {
  const gradient = ctx.createLinearGradient(x, y, tailX, tailY);
  gradient.addColorStop(0, `rgba(${color},1)`);
  gradient.addColorStop(1, `rgba(${color},0)`);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = gradient;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(tailX, tailY);
  ctx.stroke();
}

// Fireflies wandering about and lighting up, with a few leaves in the wind.
function forest(stage: Stage): Painter {
  const { unit } = stage;
  const lights = [glow('196,255,110'), glow('255,226,110')];
  const flies = many(stage, 17, 8, () => ({
    x: between(0, stage.width),
    y: between(0, stage.height),
    angle: between(0, TAU),
    speed: between(9, 24) * unit,
    size: between(16, 32) * unit,
    light: pick(lights),
    rhythm: between(0.5, 1.1),
    phase: between(0, TAU),
  }));
  const leafSprites = ['#8a9a3c', '#b9863a', '#6f8f45'].map((color) =>
    sprite((ctx) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-0.95, 0);
      ctx.quadraticCurveTo(-0.1, -0.75, 0.95, 0);
      ctx.quadraticCurveTo(-0.1, 0.75, -0.95, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 0.06;
      ctx.beginPath();
      ctx.moveTo(-0.9, 0);
      ctx.lineTo(0.8, 0);
      ctx.stroke();
    }),
  );
  const leaves = many(stage, 5, 2, () => ({
    x: between(0, stage.width),
    y: between(0, stage.height),
    size: between(11, 18) * unit,
    speed: between(16, 34) * unit,
    turn: between(-0.9, 0.9),
    image: pick(leafSprites),
    phase: between(0, TAU),
  }));
  return (ctx, time, dt) => {
    for (const leaf of leaves) {
      leaf.x = wrap(leaf.x + leaf.speed * dt, stage.width, 30);
      leaf.y = wrap(leaf.y + (leaf.speed * 0.55 + Math.sin(time * 0.9 + leaf.phase) * 14 * unit) * dt, stage.height, 30);
      stamp(ctx, leaf.image, leaf.x, leaf.y, leaf.size, 0.5, leaf.phase + time * leaf.turn);
    }
    for (const fly of flies) {
      fly.angle += (Math.sin(time * 0.7 + fly.phase) + between(-1, 1)) * 1.4 * dt;
      fly.x = wrap(fly.x + Math.cos(fly.angle) * fly.speed * dt, stage.width, 20);
      fly.y = wrap(fly.y + Math.sin(fly.angle) * fly.speed * 0.7 * dt, stage.height, 20);
      // Dark for a while, then a soft flash.
      const light = Math.max(0, Math.sin(time * fly.rhythm + fly.phase) * 1.25 - 0.1) ** 1.5;
      stamp(ctx, fly.light, fly.x, fly.y, fly.size, Math.min(0.95, 0.06 + light));
    }
  };
}

// Glimmering motes rising through a faint northern light, now and then a shooting star.
function aurora(stage: Stage): Painter {
  const { unit } = stage;
  const colors = ['94,255,195', '84,214,255', '172,140,255'];
  const lights = colors.map(glow);
  const veils = colors.map((color) => disc([[0, `rgba(${color},0.5)`], [0.5, `rgba(${color},0.16)`], [1, `rgba(${color},0)`]]));
  const motes = many(stage, 34, 14, () => ({
    x: between(0, stage.width),
    y: between(0, stage.height),
    speed: between(5, 17) * unit,
    size: between(5, 15) * unit,
    light: pick(lights),
    rhythm: between(0.5, 1.6),
    phase: between(0, TAU),
  }));
  const star = visitor(
    between(2, 5),
    [9, 18],
    () => ({ x: between(stage.width * 0.3, stage.width * 1.05), y: between(0, stage.height * 0.4), life: 0 }),
    (item) => item.life > 1,
    (ctx, item, dt) => {
      item.life += dt / 0.95;
      const speed = 620 * unit;
      item.x -= speed * dt;
      item.y += speed * 0.42 * dt;
      const alpha = Math.max(0, Math.sin(Math.min(1, item.life) * Math.PI)) * 0.85;
      streak(ctx, item.x, item.y, item.x + 130 * unit, item.y - 55 * unit, '205,246,255', 1.8 * unit, alpha);
      stamp(ctx, lights[1], item.x, item.y, 13 * unit, alpha);
    },
  );
  return (ctx, time, dt) => {
    veils.forEach((veil, index) => {
      const width = stage.width * 0.75;
      const x = stage.width * (0.15 + index * 0.35) + Math.sin(time * 0.09 + index * 2.1) * stage.width * 0.13;
      ctx.globalAlpha = 0.24 + Math.sin(time * 0.33 + index * 1.7) * 0.09;
      ctx.drawImage(veil, x - width / 2, -stage.height * 0.36, width, stage.height * 0.8);
    });
    for (const mote of motes) {
      mote.y = wrap(mote.y - mote.speed * dt, stage.height, 12);
      const x = mote.x + Math.sin(time * 0.4 + mote.phase) * 16 * unit;
      stamp(ctx, mote.light, x, mote.y, mote.size, 0.2 + (Math.sin(time * mote.rhythm + mote.phase) * 0.5 + 0.5) * 0.65);
    }
    star(ctx, time, dt);
  };
}

// Light neon drizzle with flying cars passing through it.
function city(stage: Stage): Painter {
  const { unit } = stage;
  const drops = many(stage, 26, 9, () => {
    const depth = Math.random();
    return {
      x: between(0, stage.width),
      y: between(0, stage.height),
      length: (8 + depth * 14) * unit,
      speed: (170 + depth * 230) * unit,
      alpha: 0.09 + depth * 0.15,
      color: Math.random() < 0.16 ? '#ff4d9a' : Math.random() < 0.25 ? '#36e6ff' : '#a9c8ff',
    };
  });
  const white = glow('190,240,255');
  const red = glow('255,70,120');
  const car = (first: number) =>
    visitor(
      first,
      [3, 9],
      () => {
        const direction = pick([-1, 1]);
        const depth = between(0.55, 1.15) * unit;
        return {
          x: direction > 0 ? -160 * depth : stage.width + 160 * depth,
          y: between(0.06, 0.9) * stage.height,
          direction,
          depth,
          speed: between(130, 250) * depth,
          trail: pick(['255,61,139', '47,230,255', '255,184,77']),
        };
      },
      (item) => item.x < -200 || item.x > stage.width + 200,
      (ctx, item, dt, time) => {
        const { direction, depth } = item;
        item.x += item.speed * direction * dt;
        const y = item.y + Math.sin(time * 1.3 + item.speed) * 3 * depth;
        const nose = item.x + 15 * depth * direction;
        const back = item.x - 15 * depth * direction;
        streak(ctx, back, y, back - 120 * depth * direction, y, item.trail, 2.4 * depth, 0.6);
        // Low body with a cabin, darker than the lights around it.
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = '#39415c';
        ctx.beginPath();
        ctx.moveTo(back, y + 3 * depth);
        ctx.lineTo(back, y - 2 * depth);
        ctx.lineTo(item.x - 7 * depth * direction, y - 3 * depth);
        ctx.lineTo(item.x - 3 * depth * direction, y - 7 * depth);
        ctx.lineTo(item.x + 5 * depth * direction, y - 7 * depth);
        ctx.lineTo(item.x + 10 * depth * direction, y - 2 * depth);
        ctx.lineTo(nose, y);
        ctx.lineTo(item.x + 12 * depth * direction, y + 3 * depth);
        ctx.fill();
        streak(ctx, nose, y + 1, nose + 46 * depth * direction, y + 5 * depth, '205,244,255', 5 * depth, 0.3);
        stamp(ctx, white, nose, y, 15 * depth, 0.95);
        stamp(ctx, red, back, y, 13 * depth, 0.95);
        // Glow of the hover drive.
        streak(ctx, item.x - 11 * depth, y + 4.5 * depth, item.x + 24 * depth, y + 4.5 * depth, item.trail, 1.6 * depth, 0.8);
      },
    );
  const cars = stage.width > 700 ? [car(1), car(4.5), car(8)] : [car(1.5)];
  return (ctx, time, dt) => {
    ctx.lineWidth = Math.max(0.7, 1.1 * unit);
    for (const drop of drops) {
      drop.y += drop.speed * dt;
      drop.x -= drop.speed * 0.16 * dt;
      if (drop.y > stage.height + 30) {
        drop.y = -30;
        drop.x = between(0, stage.width * 1.15);
      }
      ctx.globalAlpha = drop.alpha;
      ctx.strokeStyle = drop.color;
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x + drop.length * 0.16, drop.y - drop.length);
      ctx.stroke();
    }
    cars.forEach((paint) => paint(ctx, time, dt));
  };
}

// Warm evening light: soft circles, golden dust on the breeze and gulls gliding past.
function ocean(stage: Stage): Painter {
  const { unit } = stage;
  const bokeh = ['255,176,92', '255,122,122', '255,214,138', '196,128,255'].map((color) =>
    disc([[0, `rgba(${color},0.55)`], [0.72, `rgba(${color},0.42)`], [0.86, `rgba(${color},0.6)`], [1, `rgba(${color},0)`]]),
  );
  const golds = [glow('255,206,120'), glow('255,160,110')];
  const circles = many(stage, 11, 4, () => ({
    x: between(0, stage.width),
    y: between(0, stage.height),
    size: between(16, 64) * unit,
    speed: between(4, 12) * unit,
    image: pick(bokeh),
    phase: between(0, TAU),
  }));
  const dust = many(stage, 32, 14, () => ({
    x: between(0, stage.width),
    y: between(0, stage.height),
    size: between(5, 13) * unit,
    speed: between(8, 24) * unit,
    image: pick(golds),
    rhythm: between(0.7, 1.9),
    phase: between(0, TAU),
  }));
  const gulls = visitor(
    3,
    [12, 24],
    () => ({ x: -60, y: between(0.1, 0.65) * stage.height, speed: between(42, 66) * unit, size: between(10, 15) * unit }),
    (item) => item.x > stage.width + 120,
    (ctx, item, dt, time) => {
      item.x += item.speed * dt;
      ctx.strokeStyle = '#ffd9b0';
      ctx.lineCap = 'round';
      [[0, 0, 1], [-34, 13, 0.75], [-58, -7, 0.62]].forEach(([dx, dy, scale], index) => {
        const size = item.size * scale;
        const x = item.x + dx * unit;
        const y = item.y + dy * unit + Math.sin(time * 0.8 + index) * 4;
        // A few beats, then gliding.
        const lift = Math.sin(time * 5 + index * 1.7) * Math.max(0, Math.sin(time * 0.7 + index)) * 0.5 + 0.32;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 1.7 * scale * unit;
        ctx.beginPath();
        ctx.moveTo(x - size, y - size * lift);
        ctx.quadraticCurveTo(x - size * 0.42, y - size * (lift + 0.22), x, y);
        ctx.quadraticCurveTo(x + size * 0.42, y - size * (lift + 0.22), x + size, y - size * lift);
        ctx.stroke();
      });
      ctx.lineCap = 'butt';
    },
  );
  return (ctx, time, dt) => {
    for (const circle of circles) {
      circle.x = wrap(circle.x + circle.speed * dt, stage.width, 40);
      circle.y = wrap(circle.y - circle.speed * 0.45 * dt, stage.height, 40);
      stamp(ctx, circle.image, circle.x, circle.y, circle.size, 0.1 + (Math.sin(time * 0.45 + circle.phase) * 0.5 + 0.5) * 0.17);
    }
    for (const mote of dust) {
      mote.x = wrap(mote.x + mote.speed * dt, stage.width, 12);
      mote.y = wrap(mote.y + Math.sin(time * 0.6 + mote.phase) * 9 * unit * dt - 2.5 * dt, stage.height, 12);
      stamp(ctx, mote.image, mote.x, mote.y, mote.size, 0.12 + (Math.sin(time * mote.rhythm + mote.phase) * 0.5 + 0.5) ** 2 * 0.8);
    }
    gulls(ctx, time, dt);
  };
}

// Turning six-armed snowflakes in several sizes among fine snow.
function ice(stage: Stage): Painter {
  const { unit } = stage;
  const shapes = Array.from({ length: 12 }, (_, seed) =>
    sprite((ctx) => {
      const { lines, plates } = snowflake(seed);
      ctx.scale(1 / 11, 1 / 11);
      ctx.strokeStyle = '#e6f8ff';
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.15;
      ctx.fillStyle = 'rgba(150,226,255,0.4)';
      ctx.fill(new Path2D(plates));
      ctx.stroke(new Path2D(plates));
      ctx.stroke(new Path2D(lines));
    }, 48),
  );
  const dot = disc([[0, 'rgba(240,251,255,1)'], [0.45, 'rgba(225,246,255,0.85)'], [1, 'rgba(200,238,255,0)']]);
  const flakes = many(stage, 17, 6, (index) => {
    const size = between(11, 25);
    return {
      x: between(0, stage.width),
      y: between(0, stage.height),
      size: size * unit,
      // Bigger ones are closer and fall faster.
      speed: (13 + size * 1.3) * unit,
      alpha: 0.3 + size / 55,
      turn: between(-0.6, 0.6),
      phase: between(0, TAU),
      image: shapes[index % shapes.length],
    };
  });
  const snow = many(stage, 55, 14, () => {
    const size = between(2, 5.5);
    return { x: between(0, stage.width), y: between(0, stage.height), size: size * unit, speed: (9 + size * 6) * unit, alpha: between(0.3, 0.75), phase: between(0, TAU) };
  });
  return (ctx, time, dt) => {
    for (const flake of snow) {
      flake.y = wrap(flake.y + flake.speed * dt, stage.height, 8);
      stamp(ctx, dot, flake.x + Math.sin(time * 0.6 + flake.phase) * 12 * unit, flake.y, flake.size, flake.alpha);
    }
    for (const flake of flakes) {
      flake.y = wrap(flake.y + flake.speed * dt, stage.height, 26);
      stamp(ctx, flake.image, flake.x + Math.sin(time * 0.45 + flake.phase) * 26 * unit, flake.y, flake.size, flake.alpha, flake.phase + time * flake.turn);
    }
  };
}

export const PARTICLES: Record<ParticleTheme, (stage: Stage) => Painter> = { forest, aurora, city, ocean, ice };

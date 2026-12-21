'use client';

import { useEffect, useRef } from 'react';
import { DEFAULT_PRIMARY_COLOR } from '@/lib/palette';
import { prefersReducedMotion } from '@/utils/recap';

const PIECES_PER_SIDE = 70;
const PHONE_PIECES_PER_SIDE = 28;
const DURATION_MS = 3800;
const FADE_MS = 900;
const EXTRA_COLORS = ['#ffffff', '#ff5d8f', '#4cc9f0', '#80ed99', '#c77dff'];

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  spin: number;
  wobble: number;
  color: string;
  round: boolean;
}

// The user's accent color (a CSS variable), for canvas drawing.
function accentColor(): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue('--media-vault-primary').trim();
  return value || DEFAULT_PRIMARY_COLOR;
}

// One confetti burst from both bottom corners, drawn on a canvas over its positioned parent.
// Remount (change its key) to fire again. Does nothing with reduced motion.
export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || prefersReducedMotion()) return;

    const { width, height } = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const accent = accentColor();
    const colors = [accent, accent, ...EXTRA_COLORS];
    // Launch speed scales with the box so the pieces reach about the upper third on any size.
    const power = Math.sqrt(height) * 0.75;
    const perSide = width < 600 ? PHONE_PIECES_PER_SIDE : PIECES_PER_SIDE;
    const pieces: Piece[] = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < perSide; i++) {
        pieces.push({
          x: side < 0 ? 0 : width,
          y: height,
          vx: -side * (2 + Math.random() * 7) * (power / 14),
          vy: -(0.75 + Math.random() * 0.45) * power,
          size: 6 + Math.random() * 6,
          rotation: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 0.3,
          wobble: Math.random() * Math.PI * 2,
          color: colors[Math.floor(Math.random() * colors.length)],
          round: Math.random() < 0.3,
        });
      }
    }

    let frame = 0;
    let start: number | null = null;
    const draw = (now: number) => {
      start ??= now;
      const elapsed = now - start;
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = Math.min(1, Math.max(0, (DURATION_MS - elapsed) / FADE_MS));
      for (const p of pieces) {
        p.vy += 0.32; // gravity
        p.vx *= 0.985; // air drag
        p.vy *= 0.985;
        p.wobble += 0.12;
        p.x += p.vx + Math.sin(p.wobble) * 0.6;
        p.y += p.vy;
        p.rotation += p.spin;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Flat strips that "flip" as they fall.
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, (p.size / 2) * Math.abs(Math.cos(p.wobble)));
        }
        ctx.restore();
      }
      if (elapsed < DURATION_MS) frame = requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, width, height);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 3 }}
    />
  );
}

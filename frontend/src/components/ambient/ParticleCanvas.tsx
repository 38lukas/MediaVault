'use client';

import { useEffect, useRef } from 'react';
import { useMediaQuery } from '@mui/material';
import { PARTICLES, type ParticleTheme, type Stage } from './particles';

const PREVIEW_WIDTH = 300;

// Fills its parent with the theme's floating particles. Still for reduced motion; the browser
// stops the loop by itself while the tab is hidden.
export function ParticleCanvas({ theme }: { theme: ParticleTheme }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = useMediaQuery('(prefers-reduced-motion: reduce)', { noSsr: true });

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    // Sharper than this is not visible on small moving shapes, but costs a lot.
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    let stage: Stage | null = null;
    let paint: ReturnType<(typeof PARTICLES)[ParticleTheme]> | null = null;
    let frame = 0;
    let last = 0;
    let time = 0;

    const draw = (dt: number) => {
      if (!stage || !paint) return;
      time += dt;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.globalAlpha = 1;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, stage.width, stage.height);
      paint(ctx, time, dt);
    };
    const loop = (now: number) => {
      // Capped, so nothing jumps after the tab was hidden.
      draw(Math.min(0.05, (now - last) / 1000));
      last = now;
      frame = requestAnimationFrame(loop);
    };

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width === 0 || height === 0) return;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      if (stage && stage.width === width) {
        stage.height = height;
      } else {
        stage = { width, height, unit: width < PREVIEW_WIDTH ? 0.75 : 1 };
        paint = PARTICLES[theme](stage);
      }
      draw(0);
    });
    observer.observe(canvas);
    if (!still) frame = requestAnimationFrame(loop);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [theme, still]);

  return <canvas ref={ref} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />;
}

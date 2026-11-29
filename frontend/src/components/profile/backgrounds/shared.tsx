'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Box, type SxProps, type Theme } from '@mui/material';

// Scene coordinates shared by every background; SVG layers use this viewBox.
export const WIDTH = 1600;
export const HEIGHT = 400;

interface SceneSvgProps {
  children: ReactNode;
  // 'slice' keeps proportions (crops, bottom-aligned); 'none' stretches so scene y maps to % height.
  fit?: 'slice' | 'none';
  height?: number;
  style?: CSSProperties;
}

// Full-size SVG in scene coordinates.
export function SceneSvg({ children, fit = 'slice', height = HEIGHT, style }: SceneSvgProps) {
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${height}`}
      preserveAspectRatio={fit === 'slice' ? 'xMidYMax slice' : 'none'}
      width="100%"
      height="100%"
      style={{ position: 'absolute', inset: 0, display: 'block', ...style }}
    >
      {children}
    </svg>
  );
}

// Absolutely positioned layer filling the scene. Animate only transform/opacity on layers so the
// browser can move the already-painted layer on the GPU instead of repainting it every frame.
export function Layer({ children, sx }: { children?: ReactNode; sx?: SxProps<Theme> }) {
  return (
    <Box sx={[{ position: 'absolute', inset: 0 }, ...(Array.isArray(sx) ? sx : [sx])]}>{children}</Box>
  );
}

// Root of a scene: clips everything and paints the sky.
export function SceneRoot({ background, children }: { background: string; children: ReactNode }) {
  return (
    // Size container, so scene elements can be sized relative to the header height (cqh).
    <Box aria-hidden sx={{ position: 'absolute', inset: 0, overflow: 'hidden', background, containerType: 'size' }}>
      {children}
    </Box>
  );
}

// Jagged ridge from left to right, closed along the bottom edge.
export function ridgePath(random: () => number, base: number, amplitude: number, steps: number): string {
  let path = `M-20,${HEIGHT}L-20,${base}`;
  for (let i = 0; i <= steps; i += 1) {
    path += `L${(i / steps) * (WIDTH + 40) - 20},${base - random() * amplitude}`;
  }
  return `${path}L${WIDTH + 20},${HEIGHT}Z`;
}

// Sine wave across twice the scene width (tiles seamlessly when shifted by half), filled down to `bottom`.
export function wavePath(base: number, amplitude: number, waves: number, bottom: number, phase = 0): string {
  const width = WIDTH * 2;
  const wavelength = WIDTH / waves;
  let path = `M0,${bottom}`;
  for (let x = 0; x <= width; x += 10) {
    path += `L${x},${(base + amplitude * Math.sin((2 * Math.PI * x) / wavelength + phase)).toFixed(1)}`;
  }
  return `${path}L${width},${bottom}Z`;
}

// Stars as one path of tiny squares (cheap to draw, crisp at any size).
export function starPath(random: () => number, count: number, maxY: number, maxSize: number): string {
  let path = '';
  for (let i = 0; i < count; i += 1) {
    const x = random() * WIDTH;
    const y = random() * maxY;
    const size = 0.8 + random() * maxSize;
    path += `M${x.toFixed(1)},${y.toFixed(1)}h${size.toFixed(1)}v${size.toFixed(1)}h${(-size).toFixed(1)}Z`;
  }
  return path;
}

// Tracks whether an element is on screen, so its animations can pause while scrolled away.
export function useOnScreen<T extends Element>(enabled = true) {
  const ref = useRef<T>(null);
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const node = ref.current;
    if (!node || !enabled) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled]);
  return { ref, onScreen };
}

// Pauses all descendant animations off screen and drops them for users who prefer reduced motion.
export function motionGuardSx(onScreen: boolean) {
  return {
    ...(!onScreen && { '& *': { animationPlayState: 'paused !important' } }),
    '@media (prefers-reduced-motion: reduce)': { '& *': { animation: 'none !important' } },
  } as const;
}

'use client';

import { Box } from '@mui/material';
import { useAppSelector } from '@/redux/hooks';
import { ParticleCanvas } from './ParticleCanvas';

// Particles floating behind every page, chosen under Settings › Display.
export function AmbientBackground() {
  const theme = useAppSelector((state) => state.settings.particles);
  if (theme === 'none') return null;
  return (
    // 100lvh: the canvas must not resize when a phone browser hides its address bar.
    <Box sx={{ position: 'fixed', top: 0, left: 0, right: 0, height: '100lvh', zIndex: -1, pointerEvents: 'none' }}>
      <ParticleCanvas theme={theme} />
    </Box>
  );
}

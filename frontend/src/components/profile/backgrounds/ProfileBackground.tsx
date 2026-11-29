'use client';

import { useEffect, useRef, useState, type ComponentType } from 'react';
import { Box } from '@mui/material';
import type { ProfileBackgroundId } from '@/types/profile';
import { AuroraBackground } from './AuroraBackground';
import { CityRainBackground } from './CityRainBackground';
import { ForestBackground } from './ForestBackground';
import { OceanSunsetBackground } from './OceanSunsetBackground';
import { SynthwaveBackground } from './SynthwaveBackground';

const SCENES: Record<Exclude<ProfileBackgroundId, 'none'>, ComponentType> = {
  forest: ForestBackground,
  aurora: AuroraBackground,
  synthwave: SynthwaveBackground,
  city: CityRainBackground,
  ocean: OceanSunsetBackground,
};

interface ProfileBackgroundProps {
  id: string | null | undefined;
  // Darken the scene so text on top stays readable (off for small previews).
  dimmed?: boolean;
}

// Animated scene filling its positioned parent. Pauses while off screen; still for reduced motion.
export function ProfileBackground({ id, dimmed = true }: ProfileBackgroundProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  const Scene = id && id in SCENES ? SCENES[id as keyof typeof SCENES] : null;

  useEffect(() => {
    const node = ref.current;
    if (!node || !Scene) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, [Scene]);

  if (!Scene) return null;

  return (
    <Box
      ref={ref}
      aria-hidden
      data-profile-bg
      sx={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        borderRadius: 'inherit',
        pointerEvents: 'none',
        ...(!onScreen && { '& *': { animationPlayState: 'paused !important' } }),
        '@media (prefers-reduced-motion: reduce)': { '& *': { animation: 'none !important' } },
      }}
    >
      <Scene />
      {dimmed && (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(to right, rgba(0,0,0,0.5), rgba(0,0,0,0.2) 45%, rgba(0,0,0,0.2) 60%, rgba(0,0,0,0.45))',
          }}
        />
      )}
    </Box>
  );
}

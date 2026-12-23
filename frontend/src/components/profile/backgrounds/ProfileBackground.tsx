'use client';

import type { ComponentType } from 'react';
import { Box } from '@mui/material';
import type { ProfileBackgroundId } from '@/types/profile';
import { AuroraBackground } from './AuroraBackground';
import { CityRainBackground } from './CityRainBackground';
import { ForestBackground } from './ForestBackground';
import { IceBackground } from './IceBackground';
import { motionGuardSx, useOnScreen } from './shared';
import { OceanSunsetBackground } from './OceanSunsetBackground';

const SCENES: Record<Exclude<ProfileBackgroundId, 'none'>, ComponentType> = {
  forest: ForestBackground,
  aurora: AuroraBackground,
  city: CityRainBackground,
  ocean: OceanSunsetBackground,
  ice: IceBackground,
};

interface ProfileBackgroundProps {
  id: string | null | undefined;
  // Darken the scene so text on top stays readable (off for small previews).
  dimmed?: boolean;
}

// Animated scene filling its positioned parent. Pauses while off screen; still for reduced motion.
export function ProfileBackground({ id, dimmed = true }: ProfileBackgroundProps) {
  const Scene = id && id in SCENES ? SCENES[id as keyof typeof SCENES] : null;
  const { ref, onScreen } = useOnScreen<HTMLDivElement>(Scene != null);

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
        ...motionGuardSx(onScreen),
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

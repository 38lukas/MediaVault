'use client';

import type { ComponentType, ReactNode } from 'react';
import { Box } from '@mui/material';
import type { AvatarFrameId } from '@/types/profile';
import { motionGuardSx, useOnScreen } from '../backgrounds/shared';
import { FRAME_PADDING } from './FrameParts';
import { IceFrame } from './IceFrame';
import { AuroraFrame, CityFrame, ForestFrame, OceanFrame } from './ThemeFrames';

const FRAMES: Record<Exclude<AvatarFrameId, 'none'>, ComponentType> = {
  forest: ForestFrame,
  aurora: AuroraFrame,
  city: CityFrame,
  ocean: OceanFrame,
  ice: IceFrame,
};

interface AvatarFrameProps {
  id: string | null | undefined;
  children: ReactNode;
}

// Animated themed frame around the avatar. Decorations never take clicks, so uploading still works.
// Pauses while off screen; still for reduced motion. Without a frame the avatar renders unchanged.
export function AvatarFrame({ id, children }: AvatarFrameProps) {
  const Frame = id && id in FRAMES ? FRAMES[id as keyof typeof FRAMES] : null;
  const { ref, onScreen } = useOnScreen<HTMLDivElement>(Frame != null);

  if (!Frame) return <>{children}</>;

  return (
    <Box ref={ref} sx={{ '--avatar-border': 'none', position: 'relative', p: `${FRAME_PADDING}px`, lineHeight: 0, flexShrink: 0 }}>
      {children}
      <Box aria-hidden sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', ...motionGuardSx(onScreen) }}>
        <Frame />
      </Box>
    </Box>
  );
}

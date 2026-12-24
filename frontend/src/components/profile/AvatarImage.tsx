'use client';

import { useEffect, useRef } from 'react';
import { Box, useMediaQuery, type SxProps, type Theme } from '@mui/material';
import { PersonOutlinedIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';

// Shrinking to about the shown size keeps small icons smooth.
const ICON_MAX_PX = 96;
const STILL_MAX_PX = 512;

interface AvatarImageProps {
  // Without a picture a person icon takes its place.
  src: string | null | undefined;
  alt?: string;
  // Show only the first frame of an animated picture. Reduced motion always does.
  still?: boolean;
  sx?: SxProps<Theme>;
}

// Profile picture that fills the size given by sx. GIFs and animated WebP play unless still.
export function AvatarImage({ src, alt = '', still = false, sx }: AvatarImageProps) {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)', { noSsr: true });
  const frozen = still || reducedMotion;
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!frozen || !src) return;
    const image = new Image();
    // Drawing works without CORS headers from the bucket; only reading the pixels back would not.
    image.onload = () => {
      const canvas = canvasRef.current;
      const context = canvas?.getContext('2d');
      if (!canvas || !context) return;
      const scale = Math.min(1, (still ? ICON_MAX_PX : STILL_MAX_PX) / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
    };
    image.src = src;
    return () => {
      image.onload = null;
    };
  }, [src, frozen, still]);

  if (!src) {
    return (
      <Box
        {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })}
        sx={[
          {
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
            boxSizing: 'border-box',
            border: `1px solid ${palette.border}`,
            backgroundColor: palette.surfaceElevated,
            color: palette.primary,
          },
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
      >
        <PersonOutlinedIcon sx={{ width: '50%', height: '50%' }} />
      </Box>
    );
  }

  const imageSx = [
    { objectFit: 'cover', display: 'block', flexShrink: 0 },
    ...(Array.isArray(sx) ? sx : [sx]),
  ] as SxProps<Theme>;

  return frozen ? (
    <Box
      component="canvas"
      ref={canvasRef}
      {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })}
      sx={imageSx}
    />
  ) : (
    <Box component="img" src={src} alt={alt} draggable={false} sx={imageSx} />
  );
}

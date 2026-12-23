'use client';

import { useState, type ElementType } from 'react';
import { Box } from '@mui/material';
import { ImageOutlinedIcon, TYPE_FILTER_ICONS } from '@/lib/icons';
import { palette } from '@/lib/palette';

interface MediaCoverProps {
  src?: string | null;
  title: string;
  mediaType?: string | null;
  // The title is already written next to the cover: hide the cover from screen readers.
  decorative?: boolean;
  lazy?: boolean;
}

const COVER_ICONS: Record<string, ElementType> = {
  ...TYPE_FILTER_ICONS,
  Game: TYPE_FILTER_ICONS['Game/DLC'],
  DLC: TYPE_FILTER_ICONS['Game/DLC'],
};

// Cover filling its parent; a dark tile with type icon and title when there is no poster or it fails to load.
export function MediaCover({ src, title, mediaType, decorative = false, lazy = false }: MediaCoverProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (src && src !== failedSrc) {
    return (
      <Box
        component="img"
        src={src}
        alt={decorative ? '' : title}
        draggable={false}
        loading={lazy ? 'lazy' : undefined}
        decoding="async"
        onError={() => setFailedSrc(src)}
        sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
      />
    );
  }

  const Icon = COVER_ICONS[mediaType ?? ''] ?? ImageOutlinedIcon;
  return (
    <Box
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': title })}
      sx={{
        width: '100%',
        height: '100%',
        containerType: 'inline-size',
        background: `radial-gradient(90% 60% at 50% 30%, ${palette.borderMuted}, transparent), linear-gradient(160deg, #262626, ${palette.surface})`,
      }}
    >
      <Box
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '6cqw',
          p: '8cqw',
          textAlign: 'center',
        }}
      >
        <Icon sx={{ fontSize: '30cqw', color: palette.borderSelected, '@container (max-width: 59.9px)': { fontSize: '56cqw' } }} />
        <Box
          component="span"
          className="media-cover-title"
          sx={{
            maxWidth: '100%',
            fontSize: 'clamp(0.7rem, 9cqw, 1rem)',
            fontWeight: 600,
            lineHeight: 1.3,
            color: 'rgba(255,255,255,0.72)',
            overflowWrap: 'anywhere',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            // Thumbnails have no room for text.
            '@container (max-width: 59.9px)': { display: 'none' },
          }}
        >
          {title}
        </Box>
      </Box>
    </Box>
  );
}

'use client';

import React, { memo } from 'react';
import { Box, Typography } from '@mui/material';
import Image from 'next/image';
import { FavoriteIcon, ReplayIcon } from '@/lib/icons';
import { hasRewatch, mediaDisplayTitle, type MediaItem } from '@/types/media';
import { useT } from '@/i18n';
import { mediaTypeLabel, statusLabel } from '@/i18n/labels';
import { palette } from '@/lib/palette';
import { getStatusColor } from '@/utils/mediaStatus';
import { StarRating } from '@/components/common/StarRating';
import { FALLBACK_POSTER } from '@/lib/images';

export type { MediaItem };

interface MediaCardProps {
  item: MediaItem;
  onClick?: () => void;
  // Stable alternative to onClick: the card calls it with its item, so memoization keeps working.
  onSelect?: (item: MediaItem) => void;
}

// Poster card with hover overlay and status-colored outline glow.
export const MediaCard = memo(function MediaCard({ item, onClick, onSelect }: MediaCardProps) {
  const t = useT();
  const statusStyle = getStatusColor(item.status);
  const title = mediaDisplayTitle(item);
  const showRewatchBadge = hasRewatch(item);

  return (
    <Box
      onClick={onClick ?? (onSelect ? () => onSelect(item) : undefined)}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        cursor: 'pointer',
        transition: 'transform 0.2s ease-in-out',
        '&:hover': {
          transform: 'translateY(-4px)',
          '& .media-card-overlay, & .media-card-badges': {
            opacity: 1,
          },
        },
        // Touch: no sticky hover lift; the favorite / rewatch badges stay visible (the overlay is only decoration).
        '@media (hover: none)': {
          '&:hover': { transform: 'none' },
          '& .media-card-badges': { opacity: 1 },
        },
      }}
    >
      <Box
        sx={{
          borderRadius: 2,
          boxShadow: `
            0 0 0 1.5px ${statusStyle.color}55,
            0 0 12px ${statusStyle.color}40,
            0 4px 10px rgba(0, 0, 0, 0.35)
          `,
        }}
      >
        <Box
          sx={{
            position: 'relative',
            aspectRatio: '2 / 3',
            borderRadius: 2,
            overflow: 'hidden',
            backgroundColor: palette.paper,
          }}
        >
          <Image
            src={item.poster_path || FALLBACK_POSTER}
            alt={title}
            fill
            sizes="(max-width: 600px) 50vw, (max-width: 900px) 33vw, 20vw"
            style={{ objectFit: 'cover' }}
          />

          {(item.is_favorite || showRewatchBadge) && (
            <Box
              className="media-card-badges"
              sx={{
                position: 'absolute',
                top: 8,
                left: 8,
                zIndex: 1,
                display: 'flex',
                alignItems: 'center',
                gap: 0.75,
                color: palette.primary,
                opacity: 0,
                transition: 'opacity 0.2s ease-in-out',
                pointerEvents: 'none',
                filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.85))',
              }}
            >
              {item.is_favorite && (
                <FavoriteIcon
                  aria-label={t('library.favorite')}
                  titleAccess={t('library.favorite')}
                  sx={{ fontSize: 22 }}
                />
              )}
              {showRewatchBadge && (
                <ReplayIcon
                  aria-label={t('library.rewatchedAria')}
                  titleAccess={t('library.rewatched')}
                  sx={{ fontSize: 22 }}
                />
              )}
            </Box>
          )}

          <Box
            className="media-card-overlay"
            sx={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.4) 60%, rgba(0,0,0,0) 100%)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              p: { xs: 1, sm: 1.5 },
              opacity: 0,
              transition: 'opacity 0.2s ease-in-out',
            }}
          >
            <Typography
              variant="subtitle2"
              sx={{
                fontWeight: 'bold',
                color: 'white',
                lineHeight: 1.2,
                overflowWrap: 'anywhere',
                display: '-webkit-box',
                WebkitLineClamp: 3,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {title}
            </Typography>
            <Box
              sx={{
                mt: 0.5,
                display: 'flex',
                alignItems: 'center',
                gap: 0.75,
                flexWrap: 'wrap',
              }}
            >
              <Typography variant="caption" sx={{ color: 'grey.400' }}>
                {mediaTypeLabel(t, item.media_type)}
              </Typography>
              <Box
                sx={{
                  py: 0.15,
                  px: 0.55,
                  borderRadius: 1,
                  backgroundColor: statusStyle.bg,
                  border: `1px solid ${statusStyle.border}`,
                  color: statusStyle.color,
                  fontWeight: 600,
                  fontSize: { xs: '0.7rem', md: '0.65rem' },
                  letterSpacing: '0.02em',
                  textTransform: 'capitalize',
                  lineHeight: 1.2,
                }}
              >
                {statusLabel(t, item.status)}
              </Box>
            </Box>
            {item.rating != null && (
              <Box sx={{ mt: 0.75 }}>
                <StarRating value={item.rating} readOnly size="small" />
              </Box>
            )}
          </Box>
        </Box>
      </Box>
    </Box>
  );
});

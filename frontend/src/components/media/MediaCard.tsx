'use client';

import { memo, type KeyboardEvent } from 'react';
import { Box, Typography } from '@mui/material';
import { FavoriteIcon, ReplayIcon } from '@/lib/icons';
import { hasRewatch, mediaDisplayTitle, type MediaItem } from '@/types/media';
import { useLocale, useT } from '@/i18n';
import { mediaTypeLabel, statusLabel } from '@/i18n/labels';
import { palette } from '@/lib/palette';
import { getStatusColor } from '@/utils/mediaStatus';
import { toStars } from '@/utils/rating';
import { StarRating } from '@/components/common/StarRating';
import { cardFact } from './cardFact';
import { MediaCover } from './MediaCover';

export type { MediaItem };

interface MediaCardProps {
  item: MediaItem;
  onClick?: () => void;
  // Stable alternative to onClick: the card calls it with its item, so memoization keeps working.
  onSelect?: (item: MediaItem) => void;
}

const EASE = 'cubic-bezier(.2,.8,.2,1)';
// Cards this narrow only have room for the title.
const SMALL_CARD = '@container (max-width: 109.9px)';

// Poster card with a status-colored glow; hover or keyboard focus brightens it and fades in the details.
export const MediaCard = memo(function MediaCard({ item, onClick, onSelect }: MediaCardProps) {
  const t = useT();
  const locale = useLocale();
  const { color } = getStatusColor(item.status);
  const title = mediaDisplayTitle(item);
  const status = statusLabel(t, item.status);
  const fact = cardFact(item, t, locale);
  const stars = toStars(item.rating);
  const showRewatchBadge = hasRewatch(item);
  const activate = onClick ?? (onSelect ? () => onSelect(item) : undefined);

  const label = [
    title,
    mediaTypeLabel(t, item.media_type),
    status,
    fact,
    stars != null && t(stars === 1 ? 'rating.stars_one' : 'rating.stars', { stars: stars.toLocaleString(locale) }),
    item.is_favorite && t('library.favorite'),
    showRewatchBadge && t('library.rewatched'),
  ]
    .filter(Boolean)
    .join(', ');

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (!event.repeat) activate?.();
  };

  return (
    <Box
      {...(activate && { role: 'button', tabIndex: 0, 'aria-label': label, onClick: activate, onKeyDown })}
      sx={{
        position: 'relative',
        width: '100%',
        borderRadius: 2,
        cursor: activate ? 'pointer' : 'default',
        boxShadow: `0 0 0 1.5px ${color}55, 0 0 12px ${color}40, 0 4px 10px rgba(0, 0, 0, 0.35)`,
        transition: `transform 0.22s ${EASE}`,
        // Stronger glow on its own layer, so only its opacity animates.
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: 0,
          borderRadius: 'inherit',
          boxShadow: `0 0 0 1.5px ${color}, 0 0 26px ${color}99`,
          opacity: 0,
          transition: 'opacity 0.22s',
          pointerEvents: 'none',
        },
        '& .media-card-cover': { height: '100%', transition: `transform 0.35s ${EASE}` },
        '& .media-card-overlay, & .media-card-badges': { opacity: 0, transition: 'opacity 0.22s' },
        '& .media-card-text': { transform: 'translateY(8px)', transition: `transform 0.22s ${EASE}` },
        // The overlay repeats the title of the "no cover" tile.
        '& .media-cover-title': { transition: 'opacity 0.22s' },
        '&:hover, &:focus-visible': {
          transform: 'translateY(-4px)',
          '&::before, & .media-card-overlay, & .media-card-badges': { opacity: 1 },
          '& .media-card-cover': { transform: 'scale(1.04)' },
          '& .media-card-text': { transform: 'none' },
          '& .media-cover-title': { opacity: 0 },
        },
        '&:focus-visible': { outline: `2px solid ${palette.primary}`, outlineOffset: 3 },
        // Touch: no sticky hover lift; the favorite / rewatch badges stay visible.
        '@media (hover: none)': {
          '&:hover': { transform: 'none', '&::before': { opacity: 0 }, '& .media-card-cover': { transform: 'none' } },
          '& .media-card-badges': { opacity: 1 },
        },
        '@media (prefers-reduced-motion: reduce)': {
          '&, &:hover, &:focus-visible': {
            transform: 'none',
            '& .media-card-cover, & .media-card-text': { transform: 'none' },
          },
        },
      }}
    >
      <Box
        sx={{
          position: 'relative',
          containerType: 'inline-size',
          aspectRatio: '2 / 3',
          borderRadius: 2,
          overflow: 'hidden',
          backgroundColor: palette.paper,
        }}
      >
        <Box className="media-card-cover">
          <MediaCover src={item.poster_path} title={title} mediaType={item.media_type} lazy />
        </Box>

        {(item.is_favorite || showRewatchBadge) && (
          <Box
            className="media-card-badges"
            sx={{
              position: 'absolute',
              top: 8,
              right: 8,
              display: 'flex',
              gap: 0.75,
              color: palette.primary,
              pointerEvents: 'none',
              filter: 'drop-shadow(0 0 1px rgba(0,0,0,0.9)) drop-shadow(0 1px 3px rgba(0,0,0,0.85))',
              '& svg': { fontSize: 20, [SMALL_CARD]: { fontSize: 16 } },
            }}
          >
            {showRewatchBadge && <ReplayIcon />}
            {item.is_favorite && <FavoriteIcon />}
          </Box>
        )}

        <Box
          className="media-card-overlay"
          sx={{
            position: 'absolute',
            inset: 'auto 0 0',
            // Lower 65 % of the cover; grows only if a narrow card needs more room for its text.
            minHeight: '65%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            p: 1.25,
            pt: 5,
            color: palette.textOnDark,
            background: 'linear-gradient(to top, rgba(0,0,0,0.94) 15%, rgba(0,0,0,0.72) 60%, transparent)',
            textShadow: '0 1px 3px rgba(0,0,0,0.8)',
            pointerEvents: 'none',
            [SMALL_CARD]: { p: 0.75, pt: 4 },
          }}
        >
          <Box className="media-card-text">
            <Typography
              variant="subtitle2"
              sx={{
                fontWeight: 700,
                lineHeight: 1.25,
                overflowWrap: 'anywhere',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                [SMALL_CARD]: { fontSize: '0.75rem' },
              }}
            >
              {title}
            </Typography>
            <Box sx={{ [SMALL_CARD]: { display: 'none' } }}>
              {item.rating != null && (
                <Box sx={{ mt: 0.5, ml: '-2px', display: 'flex' }}>
                  <StarRating value={item.rating} readOnly size="small" />
                </Box>
              )}
              {/* Each part carries its dot in the left gap; the negative margin clips it at every line start. */}
              <Box sx={{ mt: 0.5, overflow: 'hidden', fontSize: '0.75rem', lineHeight: 1.4 }}>
                <Box
                  sx={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    ml: '-12px',
                    '& > span': { position: 'relative', pl: '12px', whiteSpace: 'nowrap' },
                    '& > span::before': { content: '"·"', position: 'absolute', left: '4px', color: 'rgba(255,255,255,0.72)' },
                  }}
                >
                  <Box component="span" sx={{ color, fontWeight: 600 }}>
                    {status}
                  </Box>
                  {fact && (
                    <Box component="span" sx={{ color: 'rgba(255,255,255,0.78)' }}>
                      {fact}
                    </Box>
                  )}
                </Box>
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
});

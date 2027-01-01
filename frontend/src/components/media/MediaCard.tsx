'use client';

import { memo, type KeyboardEvent, type PointerEvent } from 'react';
import { Box, Typography } from '@mui/material';
import { FavoriteIcon, ReplayIcon, StickyNoteIcon } from '@/lib/icons';
import { hasRewatch, mediaDisplayTitle, unifiedStatusLabel, type MediaItem, type RatingDisplay } from '@/types/media';
import { useLocale, useT } from '@/i18n';
import { mediaTypeLabel, statusLabel } from '@/i18n/labels';
import { palette } from '@/lib/palette';
import { RARITY, rarityOf } from '@/lib/rarity';
import { useOwnRatingsHidden, useRatingFormat } from '@/lib/useRatingFormat';
import { useAppSelector } from '@/redux/hooks';
import { getStatusColor } from '@/utils/mediaStatus';
import { StarRating } from '@/components/common/StarRating';
import { cardFact } from './cardFact';
import { MediaCover } from './MediaCover';
import { CardFlash, RarityFrame, RarityShine } from './RarityFrame';

export type { MediaItem };

interface MediaCardProps {
  item: MediaItem;
  onClick?: () => void;
  // Stable alternative to onClick: the card calls it with its item, so memoization keeps working.
  onSelect?: (item: MediaItem) => void;
  // Keeps the hover look on, for the settings preview.
  revealed?: boolean;
  // Gray like a dropped title until it is pointed at; lists mark planned titles with it.
  grayed?: boolean;
  // Shows ratings this way instead of the user's own, for the settings preview.
  display?: RatingDisplay;
}

const MARKED_STATUSES = ['Active', 'Played', 'Shelved', 'Dropped'];
const EASE = 'cubic-bezier(.2,.8,.2,1)';
// How far a card leans towards the mouse at its edges, in degrees.
const TILT = 11;
const TILT_VARS = ['--tilt-x', '--tilt-y', '--shine-x', '--shine-y'];
// Cards this narrow only have room for the title.
const SMALL_CARD = '@container (max-width: 109.9px)';

// The card follows the mouse. Written straight to the element: a render per mouse move would be too slow.
function tilt(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return;
  const { style } = event.currentTarget;
  const box = event.currentTarget.getBoundingClientRect();
  const x = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
  const y = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));
  style.setProperty('--tilt-x', `${(0.5 - y) * 2 * TILT}deg`);
  style.setProperty('--tilt-y', `${(x - 0.5) * 2 * TILT}deg`);
  style.setProperty('--shine-x', `${x * 100}%`);
  style.setProperty('--shine-y', `${y * 100}%`);
}

// A card that has been pointed at keeps its own layer. Otherwise the browser redraws the cover on whole pixels once
// the movement ends, and it visibly jumps. Only touched cards, because a layer for each of hundreds costs memory.
function keepLayer(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.setProperty('--card-layer', 'transform');
}

function untilt(event: PointerEvent<HTMLElement>) {
  for (const name of TILT_VARS) event.currentTarget.style.removeProperty(name);
}

// Poster card with a glow in the color of its status, or with the frame of its rarity; hover or keyboard focus brightens it and fades in the details
// that are switched on in the settings.
export const MediaCard = memo(function MediaCard({ item, onClick, onSelect, revealed = false, display, grayed = false }: MediaCardProps) {
  const t = useT();
  const locale = useLocale();
  const show = useAppSelector((state) => state.settings.cardDetails);
  const { color } = getStatusColor(item.status);
  const title = mediaDisplayTitle(item);
  const status = show.status && statusLabel(t, item.status);
  const fact = show.fact && cardFact(item, t, locale);
  const ratingFormat = useRatingFormat(display);
  const ratingsHidden = useOwnRatingsHidden();
  const byRarity = ratingFormat.display === 'rarity' && !ratingsHidden;
  const rarity = byRarity && item.rating != null ? rarityOf(item.rating) : null;
  const rating = show.rating && !ratingsHidden ? (item.rating ?? null) : null;
  const dimmed = grayed || (show.dropped && item.status === 'Dropped');
  const showFavoriteBadge = show.badges && item.is_favorite;
  const showRewatchBadge = show.badges && hasRewatch(item);
  const showNotesBadge = show.badges && Boolean(item.notes);
  // Everything below the title; narrow cards leave it out.
  const hasMeta = rating != null || Boolean(status) || Boolean(fact);
  const hasOverlay = show.title || hasMeta;
  const singleLine = [show.title, rating != null, status || fact].filter(Boolean).length === 1;
  const activate = onClick ?? (onSelect ? () => onSelect(item) : undefined);

  const label = [
    title,
    mediaTypeLabel(t, item.media_type),
    status,
    fact,
    rating != null && ratingFormat.label(rating),
    showFavoriteBadge && t('library.favorite'),
    showRewatchBadge && t('library.rewatched'),
    showNotesBadge && t('library.hasNotes'),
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
      className={revealed ? 'media-card media-card-revealed' : 'media-card'}
      onPointerEnter={keepLayer}
      {...(show.tilt && { onPointerMove: tilt, onPointerLeave: untilt })}
      {...(activate && { role: 'button', tabIndex: 0, 'aria-label': label, onClick: activate, onKeyDown })}
      sx={{
        position: 'relative',
        width: '100%',
        '--card-radius': (theme) => `${Number(theme.shape.borderRadius) * 2}px`,
        borderRadius: 'var(--card-radius)',
        cursor: activate ? 'pointer' : 'default',
        boxShadow: byRarity
          ? `0 0 0 1px ${palette.borderSubtle}, 0 4px 10px rgba(0, 0, 0, 0.35)`
          : `0 0 0 1.5px ${color}55, 0 0 12px ${color}40, 0 4px 10px rgba(0, 0, 0, 0.35)`,
        willChange: 'var(--card-layer, auto)',
        transition: `transform 0.22s ${EASE}`,
        // Stronger glow on its own layer, so only its opacity animates.
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: 0,
          borderRadius: 'inherit',
          boxShadow: rarity
            ? RARITY[rarity].hoverGlow
            : byRarity
              ? `0 0 0 1px ${palette.borderStrong}`
              : `0 0 0 1.5px ${color}, 0 0 26px ${color}99`,
          opacity: 0,
          transition: 'opacity 0.22s',
          pointerEvents: 'none',
        },
        '& .media-card-cover': {
          height: '100%',
          willChange: 'var(--card-layer, auto)',
          transition: `transform 0.35s ${EASE}, filter 0.22s`,
        },
        '& .media-card-frame': { position: 'absolute', inset: 0, borderRadius: 'inherit', transition: 'filter 0.22s' },
        // Only cover and frame turn gray, the status dot keeps its color.
        ...(dimmed && {
          '&:not(:hover, :focus-visible, .media-card-revealed)': {
            '& .media-card-cover, & .media-card-frame': { filter: 'grayscale(0.75) brightness(0.72)' },
          },
        }),
        '& .media-card-overlay, & .media-card-badges': { opacity: 0, transition: 'opacity 0.22s' },
        '& .media-card-text': { transform: 'translateY(8px)', transition: `transform 0.22s ${EASE}` },
        '& .media-cover-title': { transition: 'opacity 0.22s' },
        '&:hover, &:focus-visible, &.media-card-revealed': {
          transform: show.tilt
            ? 'perspective(700px) translateY(-4px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg))'
            : 'translateY(-4px)',
          '&::before, & .media-card-overlay, & .media-card-badges': { opacity: 1 },
          '& .media-card-cover': { transform: 'scale(1.04)' },
          '& .media-card-text': { transform: 'none' },
          // The overlay covers the title of the "no cover" tile; without an overlay it stays.
          ...(hasOverlay && {
            '& .media-cover-title': { opacity: 0, ...(!show.title && { [SMALL_CARD]: { opacity: 1 } }) },
          }),
        },
        '&:focus-visible': { outline: `2px solid ${palette.primary}`, outlineOffset: 3 },
        // Touch: no sticky hover lift; the note / rewatch / favorite badges stay visible.
        '@media (hover: none)': {
          '&:hover': { transform: 'none', '&::before': { opacity: 0 }, '& .media-card-cover': { transform: 'none' } },
          '& .media-card-badges': { opacity: 1 },
        },
        '@media (prefers-reduced-motion: reduce)': {
          '&, &:hover, &:focus-visible, &.media-card-revealed': {
            transform: 'none',
            '& .media-card-cover, & .media-card-text': { transform: 'none' },
          },
        },
      }}
    >
      {rarity && (
        <Box className="media-card-frame">
          <RarityFrame rarity={rarity} />
        </Box>
      )}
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
        {rarity && <RarityShine rarity={rarity} follow={show.tilt} />}
        {show.flash && <CardFlash />}
        {/* The frame no longer tells the status; finished and planned titles are clear without a mark. */}
        {show.dot && byRarity && MARKED_STATUSES.includes(unifiedStatusLabel(item.status)) && (
          <Box
            aria-hidden
            sx={{
              position: 'absolute',
              top: 8,
              left: 8,
              width: 9,
              height: 9,
              borderRadius: '50%',
              backgroundColor: color,
              boxShadow: `0 0 0 2px rgba(0, 0, 0, 0.55), 0 0 8px ${color}`,
            }}
          />
        )}

        {(showFavoriteBadge || showRewatchBadge || showNotesBadge) && (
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
            {showNotesBadge && <StickyNoteIcon />}
            {showRewatchBadge && <ReplayIcon />}
            {showFavoriteBadge && <FavoriteIcon />}
          </Box>
        )}

        {hasOverlay && (
          <Box
            className="media-card-overlay"
            sx={{
              position: 'absolute',
              inset: 'auto 0 0',
              // Part of the cover it darkens, less for a single line; grows if a narrow card needs more room.
              minHeight: singleLine ? '40%' : '65%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              p: 1.25,
              pt: 5,
              color: palette.textOnDark,
              background: 'linear-gradient(to top, rgba(0,0,0,0.94) 15%, rgba(0,0,0,0.72) 60%, transparent)',
              textShadow: '0 1px 3px rgba(0,0,0,0.8)',
              pointerEvents: 'none',
              // Without the title a small card has nothing to show here.
              [SMALL_CARD]: { p: 0.75, pt: 4, ...(!show.title && { display: 'none' }) },
            }}
          >
            <Box className="media-card-text">
              {show.title && (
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
              )}
              {hasMeta && (
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 0.5,
                    mt: show.title ? 0.5 : 0,
                    [SMALL_CARD]: { display: 'none' },
                  }}
                >
                  {rating != null && (
                    <Box sx={{ ml: '-2px', display: 'flex' }}>
                      <StarRating value={rating} readOnly size="small" display={display} />
                    </Box>
                  )}
                  {(status || fact) && (
                    // Each part carries its dot in the left gap; the negative margin clips it at every line start.
                    <Box sx={{ overflow: 'hidden', fontSize: '0.75rem', lineHeight: 1.4 }}>
                      <Box
                        sx={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          ml: '-12px',
                          '& > span': { position: 'relative', pl: '12px', whiteSpace: 'nowrap' },
                          '& > span::before': { content: '"·"', position: 'absolute', left: '4px', color: palette.textSecondary },
                        }}
                      >
                        {status && (
                          <Box component="span" sx={{ color, fontWeight: 600 }}>
                            {status}
                          </Box>
                        )}
                        {fact && (
                          <Box component="span" sx={{ color: palette.textSecondary }}>
                            {fact}
                          </Box>
                        )}
                      </Box>
                    </Box>
                  )}
                </Box>
              )}
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
});

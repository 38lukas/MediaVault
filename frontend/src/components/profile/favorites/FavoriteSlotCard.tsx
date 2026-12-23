'use client';

import type { KeyboardEvent } from 'react';
import { Box, IconButton, Typography } from '@mui/material';
import { AddIcon, CloseIcon, SearchIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useT } from '@/i18n';
import { MediaCover } from '@/components/media/MediaCover';
import type { FavoriteSlot } from '@/types/profile';
import { CrownMark, PEDESTAL_HEIGHTS, Pedestal } from './Pedestal';

const CROWN_YELLOW = '#f5c518';
const EASE = 'cubic-bezier(.2,.8,.2,1)';
const FADE = 'opacity 0.25s';

interface FavoriteSlotCardProps {
  slot: FavoriteSlot;
  readOnly: boolean;
  disabled: boolean;
  onEdit: () => void;
  onRemove: () => void;
  onCrown: (isNumberOne: boolean) => void;
}

// One favorite on its pedestal. Hover or keyboard focus lifts the cover off it and switches the light on.
export function FavoriteSlotCard({ slot, readOnly, disabled, onEdit, onRemove, onCrown }: FavoriteSlotCardProps) {
  const t = useT();
  const { title, is_number_one: numberOne } = slot;
  const lit = Boolean(title) || !readOnly;

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (!event.repeat) onEdit();
  };

  return (
    <Box
      sx={{
        // --on: 0 at rest, 1 when lit. --motion: 0 leaves only the fades (reduced motion, touch).
        '--on': 0,
        '--motion': 1,
        isolation: 'isolate',
        ...(lit && { '&:hover, &:has(:focus-visible)': { '--on': 1 } }),
        '@media (hover: none), (prefers-reduced-motion: reduce)': { '--motion': 0 },
      }}
    >
      <Box
        sx={{
          position: 'relative',
          transform: `translateY(calc(var(--on) * var(--motion) * ${title ? -8 : -3}px))`,
          transition: `transform 0.3s ${EASE}`,
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'center', height: 42 }}>
          {title && (numberOne || !readOnly) && (
            <IconButton
              size="small"
              aria-label={t(
                !numberOne ? 'favorites.markNumberOneAria' : readOnly ? 'favorites.isNumberOne' : 'favorites.clearNumberOne',
                { title },
              )}
              title={t(numberOne ? 'favorites.numberOne' : 'favorites.markNumberOne')}
              disabled={readOnly || disabled}
              onClick={() => onCrown(!numberOne)}
              sx={{
                position: 'relative',
                p: 0.25,
                color: CROWN_YELLOW,
                '&:hover': { backgroundColor: 'transparent' },
                '&.Mui-disabled': { color: CROWN_YELLOW },
                ...(numberOne
                  ? {
                      filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.65))',
                      transform: 'translateY(calc(var(--on) * var(--motion) * -3px)) scale(calc(1 + var(--on) * var(--motion) * 0.1))',
                      transition: `transform 0.4s ${EASE}`,
                      '&::before': {
                        content: '""',
                        position: 'absolute',
                        inset: -14,
                        background: 'radial-gradient(closest-side, rgba(245, 197, 24, 0.4), transparent)',
                        opacity: 'var(--on)',
                        transition: FADE,
                        pointerEvents: 'none',
                      },
                    }
                  : {
                      opacity: 'calc(var(--on) * 0.55)',
                      transition: FADE,
                      '&:hover, &:focus-visible': { opacity: 1, backgroundColor: 'transparent' },
                      '@media (hover: none)': { opacity: 0.45 },
                    }),
              }}
            >
              <CrownMark />
            </IconButton>
          )}
        </Box>

        <Box sx={{ position: 'relative', mx: '7%' }}>
          {title ? (
            <>
              {/* The cover's own colors as light around it and on the pedestal; number one shines gold instead. */}
              {slot.poster_path && !numberOne && (
                <Box
                  component="img"
                  src={slot.poster_path}
                  alt=""
                  aria-hidden
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: -1,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    filter: 'blur(22px) saturate(1.5)',
                    opacity: 'calc(var(--on) * 0.75)',
                    transition: FADE,
                    pointerEvents: 'none',
                  }}
                />
              )}
              <Box
                {...(!readOnly && {
                  role: 'button',
                  tabIndex: 0,
                  'aria-label': t('favorites.editAria', { title }),
                  onClick: onEdit,
                  onKeyDown,
                })}
                sx={{
                  position: 'relative',
                  borderRadius: 1.5,
                  cursor: readOnly ? 'default' : 'pointer',
                  boxShadow: numberOne
                    ? `0 0 0 1.5px ${CROWN_YELLOW}, 0 8px 18px rgba(0,0,0,0.35)`
                    : `0 0 0 1px ${palette.border}, 0 8px 18px rgba(0,0,0,0.28)`,
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 'inherit',
                    boxShadow: numberOne
                      ? `0 0 0 2px ${CROWN_YELLOW}, 0 0 34px rgba(245, 197, 24, 0.6)`
                      : '0 0 0 1.5px rgba(255,255,255,0.6), 0 0 22px rgba(255,255,255,0.16)',
                    opacity: 'var(--on)',
                    transition: FADE,
                    pointerEvents: 'none',
                  },
                  '&:focus-visible': { outline: `2px solid ${palette.primary}`, outlineOffset: 4 },
                }}
              >
                <Box
                  sx={{
                    position: 'relative',
                    containerType: 'inline-size',
                    aspectRatio: '2 / 3',
                    borderRadius: 1.5,
                    overflow: 'hidden',
                    backgroundColor: palette.paper,
                    // The overlay repeats the title of the "no cover" tile.
                    '& .media-cover-title': { opacity: 'calc(1 - var(--on))', transition: FADE },
                  }}
                >
                  <Box
                    sx={{
                      height: '100%',
                      transform: 'scale(calc(1 + var(--on) * var(--motion) * 0.04))',
                      transition: `transform 0.4s ${EASE}`,
                    }}
                  >
                    <MediaCover src={slot.poster_path} title={title} mediaType={slot.media_type} />
                  </Box>
                  <Box
                    aria-hidden
                    sx={{
                      position: 'absolute',
                      inset: 'auto 0 0',
                      p: 1.5,
                      pt: 6,
                      color: palette.textOnDark,
                      background: 'linear-gradient(to top, rgba(0,0,0,0.92) 15%, rgba(0,0,0,0.65) 60%, transparent)',
                      textShadow: '0 1px 3px rgba(0,0,0,0.8)',
                      opacity: 'var(--on)',
                      transition: FADE,
                      pointerEvents: 'none',
                      '@container (max-width: 139.9px)': { p: 0.75, pt: 3 },
                    }}
                  >
                    <Typography
                      variant="subtitle2"
                      sx={{
                        fontWeight: 700,
                        lineHeight: 1.25,
                        textAlign: 'center',
                        overflowWrap: 'anywhere',
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        transform: 'translateY(calc((1 - var(--on)) * var(--motion) * 8px))',
                        transition: `transform 0.3s ${EASE}`,
                        '@container (max-width: 139.9px)': { fontSize: '0.75rem', WebkitLineClamp: 2 },
                      }}
                    >
                      {title}
                    </Typography>
                  </Box>
                </Box>
              </Box>
              {!readOnly && (
                <Box
                  sx={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    display: 'flex',
                    borderRadius: 999,
                    backgroundColor: 'rgba(0,0,0,0.68)',
                    opacity: 'var(--on)',
                    transition: FADE,
                    '@media (hover: none)': { top: 0, right: 0, opacity: 1, backgroundColor: 'transparent' },
                  }}
                >
                  <IconButton
                    size="small"
                    aria-label={t('favorites.change', { slot: slot.slot + 1 })}
                    disabled={disabled}
                    onClick={onEdit}
                    // Touch: tapping the cover does the same, so the small cover stays free.
                    sx={{ ...actionButtonSx, '@media (hover: none)': { display: 'none' } }}
                  >
                    <SearchIcon sx={{ fontSize: 17 }} />
                  </IconButton>
                  <IconButton
                    size="small"
                    aria-label={t('favorites.removeAria', { title })}
                    disabled={disabled}
                    onClick={onRemove}
                    sx={{
                      ...actionButtonSx,
                      // Touch: a small disc inside a full tap target.
                      '@media (hover: none)': {
                        width: 40,
                        height: 40,
                        '& svg': { p: '4px', boxSizing: 'content-box', borderRadius: '50%', backgroundColor: 'rgba(0,0,0,0.6)' },
                      },
                    }}
                  >
                    <CloseIcon sx={{ fontSize: 17 }} />
                  </IconButton>
                </Box>
              )}
            </>
          ) : (
            <Box
              component="button"
              type="button"
              aria-label={t('favorites.addAria', { slot: slot.slot + 1 })}
              disabled={readOnly || disabled}
              onClick={onEdit}
              sx={{
                position: 'relative',
                width: '100%',
                aspectRatio: '2 / 3',
                borderRadius: 1.5,
                border: `1px dashed ${palette.borderStrong}`,
                backgroundColor: palette.fieldBg,
                color: palette.primary,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                font: 'inherit',
                p: 0,
                '&:disabled': { cursor: 'default' },
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  inset: -1,
                  borderRadius: 'inherit',
                  border: `1px dashed ${palette.primary}`,
                  background: `radial-gradient(circle at 50% 50%, color-mix(in srgb, ${palette.primary} 12%, transparent), transparent 70%)`,
                  opacity: 'var(--on)',
                  transition: FADE,
                  pointerEvents: 'none',
                },
                '&:focus-visible': { outline: `2px solid ${palette.primary}`, outlineOffset: 4 },
              }}
            >
              {!readOnly && (
                <AddIcon
                  sx={{
                    fontSize: { xs: 36, sm: 44 },
                    opacity: 'calc(0.6 + var(--on) * 0.4)',
                    transform: 'scale(calc(1 + var(--on) * var(--motion) * 0.12))',
                    transition: `${FADE}, transform 0.3s ${EASE}`,
                  }}
                />
              )}
            </Box>
          )}
        </Box>
      </Box>
      <Pedestal
        highlight={Boolean(title && numberOne)}
        occupied={Boolean(title)}
        height={PEDESTAL_HEIGHTS[slot.slot] ?? PEDESTAL_HEIGHTS[0]}
      />
    </Box>
  );
}

const actionButtonSx = {
  width: 30,
  height: 30,
  color: '#fff',
  '&:hover': { backgroundColor: 'rgba(255,255,255,0.18)' },
} as const;

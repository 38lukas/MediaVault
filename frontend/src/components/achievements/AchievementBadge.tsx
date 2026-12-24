'use client';

import { forwardRef, type ElementType, type ReactNode } from 'react';
import { keyframes } from '@emotion/react';
import { Box, type BoxProps } from '@mui/material';
import { useForkRef } from '@mui/material/utils';
import { motionGuardSx, useOnScreen } from '@/components/profile/backgrounds/shared';
import { QuestionMarkRoundedIcon } from '@/lib/icons';
import type { AchievementRarity } from '@/types/profile';
import { RARITY_STYLE } from './catalog';

// Pointy-top hexagon; HEX_PATH is the same shape inset to sit on the rim (viewBox 0 0 100 100).
export const HEX_CLIP = 'polygon(50% 0%, 93.3% 25%, 93.3% 75%, 50% 100%, 6.7% 75%, 6.7% 25%)';
const HEX_PATH = 'M50 3.5 L90.3 26.75 L90.3 73.25 L50 96.5 L9.7 73.25 L9.7 26.75 Z';

const spin = keyframes({ to: { transform: 'rotate(360deg)' } });
// Only the rotation: together with a drop-shadow the browser would have to repaint every frame.
const hue = keyframes({ from: { filter: 'hue-rotate(0deg)' }, to: { filter: 'hue-rotate(360deg)' } });
const sheen = keyframes({
  '0%': { transform: 'translateX(-140%) rotate(20deg)' },
  '45%, 100%': { transform: 'translateX(140%) rotate(20deg)' },
});
const twinkle = keyframes({
  '0%, 100%': { opacity: 0, transform: 'scale(0.3) rotate(0deg)' },
  '50%': { opacity: 1, transform: 'scale(1) rotate(90deg)' },
});
const float = keyframes({
  '0%': { opacity: 0, transform: 'translateY(0) scale(0.6)' },
  '30%': { opacity: 1 },
  '100%': { opacity: 0, transform: 'translateY(-22px) scale(1)' },
});

const pulse = keyframes({ '0%, 100%': { opacity: 0 }, '50%': { opacity: 1 } });

const SPARKLES = [
  { top: '-6%', left: '12%', size: 0.13, delay: '0s' },
  { top: '6%', right: '-6%', size: 0.09, delay: '0.8s' },
  { bottom: '8%', left: '-8%', size: 0.1, delay: '1.3s' },
  { bottom: '-4%', right: '18%', size: 0.08, delay: '0.4s' },
];

const PARTICLES = [
  { left: '20%', delay: '0s', color: '#ff7ad9' },
  { left: '48%', delay: '1.1s', color: '#3de0ff' },
  { left: '74%', delay: '0.5s', color: '#ffe14a' },
  { left: '34%', delay: '1.7s', color: '#7a5cff' },
];

// Glow around the medallion, on its own layer behind it.
function Glow({ filter, animation }: { filter: string; animation?: string }) {
  return (
    <Box aria-hidden sx={{ position: 'absolute', inset: 0, filter, ...(animation && { animation, opacity: 0, willChange: 'opacity' }) }}>
      <Box sx={{ position: 'absolute', inset: 0, clipPath: HEX_CLIP, backgroundColor: '#000' }} />
    </Box>
  );
}

export interface AchievementBadgeProps extends Omit<BoxProps, 'children'> {
  rarity: AchievementRarity | null; // null = locked
  icon?: ElementType;
  secret?: boolean; // unrevealed secret: question mark instead of the emblem
  size?: number;
  progress?: number; // 0..1, ring around locked badges
  progressRarity?: AchievementRarity; // color of the ring (the tier being worked on)
  stars?: number;
  animated?: boolean;
  children?: ReactNode; // replaces the emblem (e.g. a level number)
}

// Hexagonal medallion. Rarer tiers glow, shine and sparkle; Mythic gets a spinning holo rim.
export const AchievementBadge = forwardRef<HTMLDivElement, AchievementBadgeProps>(function AchievementBadge(
  {
    rarity,
    icon: Icon,
    secret = false,
    size = 60,
    progress,
    progressRarity,
    stars = 0,
    animated = true,
    children,
    sx,
    ...props
  },
  ref,
) {
  const style = rarity ? RARITY_STYLE[rarity] : null;
  const glow = animated && size >= 36 ? style?.glow : undefined;
  // Only the rarities with a glow move.
  const motion = Boolean(glow);
  const { ref: ownRef, onScreen } = useOnScreen<HTMLDivElement>(motion);
  const rootRef = useForkRef(ref, ownRef);
  const rimWidth = Math.max(2, Math.round(size * 0.075));
  const Emblem = secret ? QuestionMarkRoundedIcon : Icon;
  const mythic = rarity === 'Mythic';
  const shiny = rarity === 'Gold' || rarity === 'Platinum' || mythic;
  const ringColor = progressRarity ? RARITY_STYLE[progressRarity].ink : 'rgba(255,255,255,0.6)';

  return (
    <Box
      ref={rootRef}
      {...props}
      sx={[
        {
          position: 'relative',
          width: size,
          height: size,
          flexShrink: 0,
          ...motionGuardSx(onScreen),
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {glow && (
        <>
          <Glow filter={`drop-shadow(0 0 3px ${glow})`} />
          {/* The strong glow is painted once and only fades, which costs next to nothing. */}
          <Glow
            filter={`drop-shadow(0 0 10px ${glow}) drop-shadow(0 0 18px ${glow})`}
            animation={`${pulse} ${mythic ? 2.2 : 3}s ease-in-out infinite`}
          />
        </>
      )}

      {/* Rim */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          clipPath: HEX_CLIP,
          overflow: 'hidden',
          background: style
            ? mythic
              ? '#2a0f3d'
              : style.rim
            : 'linear-gradient(135deg, #3b3b3b 0%, #1d1d1d 100%)',
        }}
      >
        {mythic && (
          <Box
            aria-hidden
            sx={{
              position: 'absolute',
              inset: '-40%',
              background: RARITY_STYLE.Mythic.rim,
              animation: motion ? `${spin} 4s linear infinite` : undefined,
            }}
          />
        )}
        {/* Face */}
        <Box
          sx={{
            position: 'absolute',
            inset: rimWidth,
            clipPath: HEX_CLIP,
            overflow: 'hidden',
            background: style ? style.face : '#141414',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {children ??
            (Emblem && size >= 28 ? (
              <Box
                component="span"
                sx={{
                  display: 'flex',
                  filter: !style
                    ? undefined
                    : `drop-shadow(${mythic && motion ? '0 0 6px rgba(255,140,240,0.9)' : '0 1px 0 rgba(0,0,0,0.6)'})`,
                }}
              >
                <Emblem
                  sx={{
                    fontSize: Math.round(size * 0.46),
                    color: style ? style.ink : 'rgba(255,255,255,0.2)',
                    ...(mythic && motion && { animation: `${hue} 5s linear infinite`, willChange: 'filter' }),
                  }}
                />
              </Box>
            ) : null)}
          {shiny && motion && (
            <Box
              aria-hidden
              sx={{
                position: 'absolute',
                top: '-30%',
                bottom: '-30%',
                width: '45%',
                background:
                  'linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)',
                animation: `${sheen} ${mythic ? 2.6 : 3.6}s ease-in-out infinite`,
              }}
            />
          )}
          {mythic &&
            motion &&
            PARTICLES.map((particle, i) => (
              <Box
                key={i}
                aria-hidden
                sx={{
                  position: 'absolute',
                  bottom: '18%',
                  left: particle.left,
                  width: Math.max(2, size * 0.05),
                  height: Math.max(2, size * 0.05),
                  borderRadius: '50%',
                  backgroundColor: particle.color,
                  boxShadow: `0 0 6px ${particle.color}`,
                  animation: `${float} 2.4s ease-out infinite`,
                  animationDelay: particle.delay,
                }}
              />
            ))}
        </Box>
      </Box>

      {/* Progress ring for locked badges */}
      {!rarity && progress !== undefined && progress > 0 && (
        <Box
          component="svg"
          viewBox="0 0 100 100"
          aria-hidden
          sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}
        >
          <path
            d={HEX_PATH}
            pathLength={100}
            fill="none"
            stroke={ringColor}
            strokeWidth={Math.max(4, 260 / size)}
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeDasharray={`${Math.max(1, progress * 100)} 100`}
            style={{ filter: `drop-shadow(0 0 2px ${ringColor})` }}
          />
        </Box>
      )}

      {/* Sparkles around Platinum and Mythic */}
      {(rarity === 'Platinum' || mythic) &&
        motion &&
        SPARKLES.map((sparkle, i) => (
          <Box
            key={i}
            aria-hidden
            sx={{
              position: 'absolute',
              top: sparkle.top,
              left: sparkle.left,
              right: sparkle.right,
              bottom: sparkle.bottom,
              width: size * sparkle.size,
              height: size * sparkle.size,
              pointerEvents: 'none',
              backgroundColor: mythic ? PARTICLES[i].color : '#e9fbff',
              clipPath: 'polygon(50% 0%, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0% 50%, 38% 38%)',
              animation: `${twinkle} 2s ease-in-out infinite`,
              animationDelay: sparkle.delay,
            }}
          />
        ))}

      {/* Bonus stars for endless tracks */}
      {stars > 0 && (
        <Box
          sx={{
            position: 'absolute',
            bottom: -Math.round(size * 0.08),
            left: '50%',
            transform: 'translateX(-50%)',
            px: 0.6,
            borderRadius: 999,
            fontSize: Math.max(9, Math.round(size * 0.17)),
            fontWeight: 800,
            lineHeight: 1.5,
            whiteSpace: 'nowrap',
            color: '#1a0626',
            background: 'linear-gradient(90deg, #ff9cf0, #ffe14a)',
            boxShadow: '0 0 8px rgba(255, 156, 240, 0.7)',
          }}
        >
          ★{stars > 1 ? stars : ''}
        </Box>
      )}
    </Box>
  );
});

'use client';

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { keyframes } from '@emotion/react';
import { Box, Typography } from '@mui/material';
import { palette } from '@/lib/palette';
import { mediaDisplayTitle, type MediaItem } from '@/types/media';
import { MediaCover } from '@/components/media/MediaCover';
import { rise, staggerDelay } from './SlideParts';

// Start keyframes only (see `rise`): each animation ends on the poster's own styles.
const pop = keyframes`
  from { opacity: 0; transform: scale(0.8); }
  60% { opacity: 1; transform: scale(1.16); }
`;

// Horizontal strip that scrolls with the mouse (click and drag) or the themed scrollbar;
// touch devices keep their native swipe.
export function DragScroll({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [scrollable, setScrollable] = useState(false);

  // Only show the grab cursor when there is something to scroll.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScrollable(el.scrollWidth > el.clientWidth + 1);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [children]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || !scrollable || event.pointerType !== 'mouse' || event.button !== 0) return;
    drag.current = { x: event.clientX, left: el.scrollLeft };
    el.setPointerCapture(event.pointerId);
    setDragging(true);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !ref.current) return;
    ref.current.scrollLeft = drag.current.left - (event.clientX - drag.current.x);
  };
  const endDrag = () => {
    drag.current = null;
    setDragging(false);
  };

  const thumb = `color-mix(in srgb, ${palette.primary} 55%, transparent)`;
  return (
    <Box
      ref={ref}
      data-no-tap={scrollable || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      sx={{
        width: '100%',
        display: 'flex',
        justifyContent: 'safe center',
        gap: { xs: 1.5, md: 2.5 },
        overflowX: 'auto',
        scrollSnapType: 'x mandatory',
        WebkitOverflowScrolling: 'touch',
        overscrollBehaviorX: 'contain',
        touchAction: 'pan-x pan-y', // the slide's pan-y would otherwise block this strip
        pt: 1,
        pb: 2,
        cursor: scrollable ? (dragging ? 'grabbing' : 'grab') : 'default',
        userSelect: 'none',
        '& > *': { flexShrink: 0, scrollSnapAlign: 'center' },
        // Slim rounded scrollbar in the accent color (WebKit/Blink).
        // The page's inherited scrollbar color would switch the styles below off.
        scrollbarColor: 'auto',
        '&::-webkit-scrollbar': { height: 6 },
        '&::-webkit-scrollbar-track': { backgroundColor: palette.borderSubtle, borderRadius: 3, mx: '10%' },
        '&::-webkit-scrollbar-thumb': { backgroundColor: thumb, borderRadius: 3 },
        '&::-webkit-scrollbar-thumb:hover': { backgroundColor: palette.primary },
        // Firefox has no scrollbar pseudo-elements.
        '@supports not selector(::-webkit-scrollbar)': {
          scrollbarWidth: 'thin',
          scrollbarColor: `${thumb} ${palette.borderSubtle}`,
        },
      }}
    >
      {children}
    </Box>
  );
}

// Row of posters; display only, they cannot be clicked. With scroll the row is a
// drag-to-scroll strip. `start` is the stagger index of the first poster. `reveal`: "countdown"
// shows the last poster first and the first one last, a little larger.
export function PosterRow({
  items,
  scroll = false,
  start = 1,
  reveal,
}: {
  items: { entry: MediaItem; caption: ReactNode }[];
  scroll?: boolean;
  start?: number;
  reveal?: 'countdown';
}) {
  const base = staggerDelay(start);
  // Countdown: the first poster starts at most 1.05 s after `base` and takes 0.45 s.
  const step = Math.min(220, 900 / Math.max(1, items.length - 1));
  const entrance = (index: number) => {
    if (reveal === 'countdown') {
      const delay = Math.round(base + (items.length - 1 - index) * step);
      return index === 0 ? `${pop} 0.45s ease ${delay + 150}ms backwards` : `${rise} 0.35s ease ${delay}ms backwards`;
    }
    return `${rise} 0.35s ease ${staggerDelay(index + start)}ms backwards`;
  };
  // Room for the enlarged first poster and its caption.
  const gap = reveal === 'countdown' ? 12 : 8;
  const perRow = items.length <= 4 ? Math.max(1, items.length) : 3;
  const posters = items.map(({ entry, caption }, index) => {
    const title = mediaDisplayTitle(entry);
    const scale = reveal === 'countdown' && index === 0 ? ' scale(1.08)' : '';
    return (
      <Box
        key={entry.id}
        sx={{
          // Phones: posters share one row (up to 4, else 3 per row) and never exceed a share of the screen height.
          width: {
            xs: scroll ? 'min(110px, max(72px, 13dvh))' : perRow === 1 ? 'min(96px, max(64px, 11dvh))' : `min(calc((100% - ${(perRow - 1) * gap}px) / ${perRow}), 110px, max(60px, 11.5dvh))`,
            md: index === 0 && !scroll ? 160 : 136,
          },
          textAlign: 'center',
          // Hover lift as a visual touch only; the cards are not clickable.
          transition: 'transform 0.2s ease',
          ...(scale && { transform: scale.trim() }),
          '@media (hover: hover)': { '&:hover': { transform: `translateY(-4px)${scale}` } },
          animation: entrance(index),
          '@media (prefers-reduced-motion: reduce)': { transition: 'none', animation: 'none' },
        }}
      >
        <Box
          sx={{
            aspectRatio: '2 / 3',
            borderRadius: 1.5,
            overflow: 'hidden',
            border: `1px solid ${index === 0 ? palette.primary : palette.border}`,
            boxShadow: '0 8px 18px rgba(0,0,0,0.35)',
            backgroundColor: palette.paper,
          }}
        >
          <MediaCover src={entry.poster_path} title={title} mediaType={entry.media_type} />
        </Box>
        <Typography variant="body2" noWrap sx={{ mt: { xs: 0.5, md: 1 }, fontWeight: 600 }}>
          {title}
        </Typography>
        <Box sx={{ display: 'flex', justifyContent: 'center', color: 'text.secondary', fontSize: '0.8125rem' }}>
          {caption}
        </Box>
      </Box>
    );
  });

  if (scroll) return <DragScroll>{posters}</DragScroll>;
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: { xs: `${gap}px`, md: 2.5 }, rowGap: { xs: `${reveal === 'countdown' ? 20 : 8}px`, md: 2.5 } }}>
      {posters}
    </Box>
  );
}

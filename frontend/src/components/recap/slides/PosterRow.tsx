'use client';

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { palette } from '@/lib/palette';
import { mediaDisplayTitle, type MediaItem } from '@/types/media';
import { FALLBACK_POSTER } from '@/lib/images';
import { stagger } from './SlideParts';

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
        pt: 1,
        pb: 2,
        cursor: scrollable ? (dragging ? 'grabbing' : 'grab') : 'default',
        userSelect: 'none',
        '& > *': { flexShrink: 0 },
        // Slim rounded scrollbar in the accent color (WebKit/Blink).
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
// drag-to-scroll strip. `start` is the stagger index of the first poster.
export function PosterRow({
  items,
  scroll = false,
  start = 1,
}: {
  items: { entry: MediaItem; caption: ReactNode }[];
  scroll?: boolean;
  start?: number;
}) {
  const posters = items.map(({ entry, caption }, index) => {
    const title = mediaDisplayTitle(entry);
    return (
      <Box
        key={entry.id}
        sx={{
          width: { xs: 110, md: index === 0 && !scroll ? 160 : 136 },
          textAlign: 'center',
          // Hover lift as a visual touch only; the cards are not clickable.
          transition: 'transform 0.2s ease',
          '&:hover': { transform: 'translateY(-4px)' },
          ...stagger(index + start),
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
          <Box
            component="img"
            src={entry.poster_path || FALLBACK_POSTER}
            alt={title}
            draggable={false}
            sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </Box>
        <Typography variant="body2" noWrap sx={{ mt: 1, fontWeight: 600 }}>
          {title}
        </Typography>
        <Box sx={{ display: 'flex', justifyContent: 'center', color: 'text.secondary', fontSize: '0.8rem' }}>
          {caption}
        </Box>
      </Box>
    );
  });

  if (scroll) return <DragScroll>{posters}</DragScroll>;
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: { xs: 1.5, md: 2.5 } }}>
      {posters}
    </Box>
  );
}

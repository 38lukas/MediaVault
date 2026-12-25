'use client';

import { useEffect, useEffectEvent, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { Box, IconButton, InputBase, Stack, Typography } from '@mui/material';
import { StatusLabel } from '@/components/common/StatusLabel';
import { EntryCover } from '@/components/journal/EntryCover';
import { useT } from '@/i18n';
import { mediaTypeLabel } from '@/i18n/labels';
import { CloseIcon, DragIndicatorIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { listItemTitle, type MediaListItem } from '@/types/lists';
import { missingCoverSx } from './MissingCard';

// Dragging this close to the edge of the screen scrolls the page; the bottom has the phone navigation.
const SCROLL_EDGE = { top: 90, bottom: 130 };
const SCROLL_STEP = 10;

// The titles of a list while it is edited: drag a row, type its place, or remove it.
export function ListRows({
  items,
  label,
  busy,
  onMove,
  onRemove,
}: {
  items: MediaListItem[];
  label: string;
  busy: boolean;
  onMove: (from: number, to: number) => void;
  onRemove: (item: MediaListItem) => void;
}) {
  const t = useT();
  const listRef = useRef<HTMLDivElement>(null);
  const pointerY = useRef(0);
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null);
  const dragging = drag !== null;

  const updateOver = useEffectEvent(() => {
    const rows = [...(listRef.current?.children ?? [])];
    const index = rows.findIndex((row) => row.getBoundingClientRect().bottom > pointerY.current);
    const over = index < 0 ? rows.length - 1 : index;
    setDrag((current) => (current && current.over !== over ? { ...current, over } : current));
  });

  useEffect(() => {
    if (!dragging) return;
    let frame = requestAnimationFrame(function step() {
      if (pointerY.current < SCROLL_EDGE.top) window.scrollBy(0, -SCROLL_STEP);
      else if (pointerY.current > window.innerHeight - SCROLL_EDGE.bottom) window.scrollBy(0, SCROLL_STEP);
      updateOver();
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [dragging]);

  // Pointer events instead of HTML drag and drop, which phones do not have.
  const startDrag = (event: PointerEvent<HTMLElement>, index: number) => {
    if (busy || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerY.current = event.clientY;
    setDrag({ from: index, over: index });
  };
  const endDrag = () => {
    if (drag && drag.from !== drag.over) onMove(drag.from, drag.over);
    setDrag(null);
  };

  const typePlace = (input: HTMLInputElement, index: number) => {
    const place = Number.parseInt(input.value, 10);
    const target = Math.min(Math.max(place, 1), items.length) - 1;
    if (Number.isNaN(place) || target === index || busy) input.value = String(index + 1);
    else onMove(index, target);
  };

  const remove = (item: MediaListItem, event: MouseEvent<HTMLElement>) => {
    // The button disappears with its row; keep the focus at this place of the list.
    const row = event.currentTarget.closest('[role="listitem"]');
    ((row?.nextElementSibling ?? row?.previousElementSibling) as HTMLElement | null)?.focus();
    onRemove(item);
  };

  return (
    <Stack ref={listRef} spacing={0.75} role="list" aria-label={label}>
      {items.map((item, index) => {
        const title = listItemTitle(item);
        const shown = item.entry ?? item.missing;
        const lifted = drag?.from === index;
        const target = drag !== null && drag.over === index && !lifted;
        return (
          <Box
            key={item.id}
            role="listitem"
            tabIndex={-1}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              pr: 0.5,
              py: 0.75,
              borderRadius: 2,
              border: `1px solid ${lifted ? palette.primary : palette.border}`,
              backgroundColor: palette.surfaceElevated,
              opacity: lifted ? 0.5 : 1,
              // The line shows on which side the dragged row will land.
              boxShadow: target
                ? `0 ${drag.over < drag.from ? -4 : 4}px 0 -1px ${palette.primary}`
                : 'none',
              '&:focus-visible': { outline: `2px solid ${palette.primary}`, outlineOffset: 2 },
            }}
          >
            <Box
              title={t('lists.dragAria', { title })}
              onPointerDown={(event) => startDrag(event, index)}
              onPointerMove={(event) => {
                pointerY.current = event.clientY;
              }}
              onPointerUp={endDrag}
              onPointerCancel={() => setDrag(null)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 36,
                height: 48,
                mr: -1,
                flexShrink: 0,
                color: 'text.secondary',
                cursor: dragging ? 'grabbing' : 'grab',
                touchAction: 'none',
                userSelect: 'none',
              }}
            >
              <DragIndicatorIcon fontSize="small" />
            </Box>
            <InputBase
              // Mounted anew after a move, so it shows the new place.
              key={index}
              defaultValue={index + 1}
              onFocus={(event) => event.target.select()}
              onBlur={(event) => typePlace(event.target as HTMLInputElement, index)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') (event.target as HTMLInputElement).blur();
              }}
              slotProps={{
                input: { 'aria-label': t('lists.placeAria', { title }), inputMode: 'numeric', maxLength: 4 },
              }}
              sx={{
                width: 40,
                flexShrink: 0,
                borderRadius: 1,
                border: `1px solid ${palette.borderMuted}`,
                '&:hover': { borderColor: palette.borderStrong },
                '&.Mui-focused': { borderColor: palette.primary },
                '& input': { textAlign: 'center', p: 0, height: 32, fontVariantNumeric: 'tabular-nums' },
              }}
            />
            <Box sx={{ flexShrink: 0, ...(item.missing && missingCoverSx) }}>
              <EntryCover src={shown.poster_path} title={title} width={34} />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 600,
                  lineHeight: 1.35,
                  overflowWrap: 'anywhere',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {title}
              </Typography>
              <Typography variant="caption" color="textSecondary" component="div" sx={{ display: 'flex', gap: 1 }}>
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                  {mediaTypeLabel(t, shown.media_type)}
                </Box>
                {item.entry ? <StatusLabel status={item.entry.status} /> : <span>{t('lists.missing')}</span>}
              </Typography>
            </Box>
            <IconButton
              aria-label={t('lists.removeAria', { title })}
              onClick={(event) => remove(item, event)}
              sx={{ width: 40, height: 40, flexShrink: 0, color: 'text.secondary' }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>
        );
      })}
    </Stack>
  );
}

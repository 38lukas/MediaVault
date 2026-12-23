'use client';

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Box } from '@mui/material';

const DURATION_MS = 260;

// Content of a foldable section: slides open and closed, and is only in the page while it is open.
export function Unfold({ open, children }: { open: boolean; children: ReactNode }) {
  const [mounted, setMounted] = useState(open);
  const ref = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(open);
  if (open && !mounted) setMounted(true);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || wasOpen.current === open) return;
    wasOpen.current = open;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // At most one screen: a long section would otherwise rush past within the first frames.
    const height = Math.min(element.scrollHeight, window.innerHeight);
    const frames = [
      { height: '0px', opacity: 0 },
      { height: `${height}px`, opacity: 1 },
    ];
    element.style.overflow = 'clip';
    const animation = element.animate(open ? frames : frames.reverse(), {
      duration: reducedMotion ? 0 : DURATION_MS,
      easing: 'cubic-bezier(0.2, 0, 0, 1)',
      fill: open ? 'none' : 'forwards',
    });
    animation.onfinish = () => {
      element.style.overflow = '';
      if (!open) setMounted(false);
    };
    return () => {
      element.style.overflow = '';
      animation.cancel();
    };
  }, [open]);

  return mounted ? <Box ref={ref}>{children}</Box> : null;
}

'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type TouchEvent } from 'react';
import Link from 'next/link';
import { useUrlParam } from '@/lib/useUrlParam';
import { keyframes } from '@emotion/react';
import { Alert, Box, IconButton, Typography } from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { buildRecapSlides } from '@/components/recap/slides/RecapSlides';
import { useRatingFormat } from '@/lib/useRatingFormat';
import { Confetti } from '@/components/recap/Confetti';
import { SectionDivider } from '@/components/common/SectionDivider';
import { RecapYearSelect } from '@/components/recap/RecapYearSelect';
import { ArrowBackIcon, ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayArrowIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { MOBILE_NAV_HEIGHT } from '@/lib/theme';
import { useGetYearRecapQuery } from '@/redux/api';
import { useAppSelector } from '@/redux/hooks';
import { getApiErrorMessage } from '@/utils/apiError';
import { useLanguage, useT } from '@/i18n';
import { parseRecapYear, prefersReducedMotion } from '@/utils/recap';

const SLIDE_MS = 6000; // Autoplay time per slide.
const HOLD_MS = 250; // A press longer than this is a hold (pause), not a tap.
// Elements inside a slide that keep their own click; tapping them never changes slides.
const SWIPE_PX = 50; // Horizontal distance that counts as a swipe.
const NO_TAP_SELECTOR = 'button, a, input, select, textarea, [role="button"], [data-no-tap]';

const slideInFromRight = keyframes`
  from { opacity: 0; transform: translateX(32px); }
  to { opacity: 1; transform: none; }
`;
const slideInFromLeft = keyframes`
  from { opacity: 0; transform: translateX(-32px); }
  to { opacity: 1; transform: none; }
`;
const fillBar = keyframes`
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
`;

// True when a key press belongs to a form field or open menu, so arrows must not change slides.
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
    target.closest('[role="listbox"], [role="dialog"]') != null
  );
}

function isNoTapTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(NO_TAP_SELECTOR) != null;
}

// True when the touch started inside a horizontally scrollable element (e.g. the poster strip),
// so its own scrolling wins over the slide swipe.
function inHorizontalScroller(target: EventTarget | null, boundary: Element): boolean {
  let el = target instanceof Element ? target : null;
  while (el && el !== boundary) {
    if (el.scrollWidth > el.clientWidth + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowX)) return true;
    el = el.parentElement;
  }
  return false;
}

// Landscape phones/small tablets: short viewport, no bottom nav (sm+), so the page may scroll a little.
const LANDSCAPE = '@media (max-height: 500px) and (min-width: 600px) and (max-width: 899.95px)';
const GAP_ABOVE_NAV = 8;
const EDGE_PX = 16; // Less than this out of view needs no hint and no pause.

// Previous / next buttons beside the slide (sm+); on phones they sit in the counter row under it.
const arrowSx = {
  position: 'absolute',
  top: '50%',
  transform: 'translateY(-50%)',
  zIndex: 2,
  width: 48,
  height: 48,
  color: palette.textOnDark,
  border: `1px solid ${palette.borderMuted}`,
  backgroundColor: 'rgba(0,0,0,0.45)',
  '&:hover': { backgroundColor: 'rgba(0,0,0,0.7)', borderColor: palette.borderStrong },
  '&.Mui-disabled': { opacity: 0.3, color: palette.textOnDark },
} as const;

const rowArrowSx = {
  width: 44,
  height: 44,
  color: palette.textOnDark,
  border: `1px solid ${palette.borderMuted}`,
  backgroundColor: 'rgba(0,0,0,0.45)',
  '&.Mui-disabled': { opacity: 0.3, color: palette.textOnDark },
} as const;

// Year recap slideshow, story style: segmented progress bars with autoplay, tap left / right
// (or arrows / keyboard) to move, press and hold to pause.
export function YearRecap() {
  const [yearParam, setYearParam] = useUrlParam('year');
  const username = useAppSelector((state) => state.auth.username);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const t = useT();
  const language = useLanguage();
  const { label: ratingLabel } = useRatingFormat();
  const year = parseRecapYear(yearParam);
  const { data, isFetching, isError, error } = useGetYearRecapQuery(year, { skip: !username });
  const recap = data?.year === year ? data : undefined;

  // The slide index belongs to one year; switching years starts again at the first slide.
  // `reading`: the user scrolled inside this slide, so it stays until they move on.
  const [position, setPosition] = useState({ year, index: 0, direction: 1, reading: false });
  const index = position.year === year ? position.index : 0;
  const direction = position.year === year ? position.direction : 1;
  const reading = position.year === year && position.reading;

  // Autoplay: off with reduced motion; paused by the button / Space, while holding, or in a hidden tab.
  const [autoplay] = useState(() => !prefersReducedMotion());
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const pressStart = useRef(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ above: false, below: false });

  const slides = useMemo(
    () =>
      recap
        ? // Own recap says "Your"; friend view shows the friend's name.
          buildRecapSlides(
            recap,
            viewingAs ?? '',
            { onRestart: () => setPosition({ year, index: 0, direction: -1, reading: false }) },
            { t, language, ratingLabel },
          )
        : [],
    [recap, viewingAs, year, t, language, ratingLabel],
  );
  const current = Math.min(index, Math.max(slides.length - 1, 0));
  const slide = slides[current];
  const stopped = paused || reading;
  const running = autoplay && !stopped && !holding && !tabHidden;

  const goTo = (next: number) => {
    if (next < 0 || next >= slides.length || next === current) return;
    setPosition({ year, index: next, direction: next > current ? 1 : -1, reading: false });
  };

  const togglePause = useCallback(() => {
    setPaused(!stopped);
    setPosition((prev) => ({ ...prev, reading: false }));
  }, [stopped]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target) || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === ' ' && !isNoTapTarget(event.target)) {
        event.preventDefault();
        togglePause();
        return;
      }
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      const step = event.key === 'ArrowRight' ? 1 : -1;
      setPosition((prev) => {
        // Clamp like the rendered slide, in case a refetch left fewer slides.
        const at = Math.min(prev.year === year ? prev.index : 0, Math.max(slides.length - 1, 0));
        const next = at + step;
        return next >= 0 && next < slides.length ? { year, index: next, direction: step, reading: false } : prev;
      });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [slides.length, togglePause, year]);

  // The slide area fills the screen under the page header: remember where it starts (CSS reads --recap-top).
  const hasSlide = slide != null;
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => el.style.setProperty('--recap-top', `${Math.round(el.getBoundingClientRect().top + window.scrollY)}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [hasSlide]);

  // Every slide starts at its top. The edges fade while there is more to scroll to.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTop = 0;
    const update = () => {
      const above = el.scrollTop > EDGE_PX;
      const below = el.scrollHeight - el.clientHeight - el.scrollTop > EDGE_PX;
      setEdges((prev) => (prev.above === above && prev.below === below ? prev : { above, below }));
    };
    const onScroll = () => {
      update();
      if (el.scrollTop <= EDGE_PX) return;
      setPosition((prev) => {
        const known = prev.year === year;
        return known && prev.reading ? prev : { year, index: current, direction: known ? prev.direction : 1, reading: true };
      });
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => {
      el.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
  }, [hasSlide, year, current]);

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const endHold = () => setHolding(false);
  // Tap: left third goes back, the rest forward. Holds and taps on controls do nothing.
  const onSlideClick = (event: MouseEvent<HTMLDivElement>) => {
    if (isNoTapTarget(event.target) || Date.now() - pressStart.current > HOLD_MS) return;
    const box = event.currentTarget.getBoundingClientRect();
    goTo(event.clientX - box.left < box.width / 3 ? current - 1 : current + 1);
  };

  const onTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    const ignore = event.touches.length !== 1 || inHorizontalScroller(event.target, event.currentTarget);
    touchStart.current = ignore ? null : { x: touch.clientX, y: touch.clientY };
  };
  // Swipe left = next, right = previous; mostly vertical gestures are scrolling, not swiping.
  const onTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    goTo(dx < 0 ? current + 1 : current - 1);
  };

  return (
    <>
      <SectionDivider
        level="page"
        label={t('recap.title')}
        startAction={
          <IconButton component={Link} href="/" size="small" aria-label={t('recap.backToProfile')} sx={{ p: { xs: 1.25, md: 0.5 }, m: { xs: -0.75, md: 0 } }}>
            <ArrowBackIcon fontSize="small" />
          </IconButton>
        }
        endAction={
          <RecapYearSelect
            year={year}
            years={data?.available_years}
            onChange={(next) => setYearParam(String(next))}
          />
        }
      />

      {isError && <Alert severity="error">{getApiErrorMessage(error, t('recap.loadFailed'), t)}</Alert>}
      {!isError && !recap && isFetching && <Loader label={t('loading.recap')} />}

      {slide && (
        <Box
          ref={stage}
          sx={{
            // Same height for every slide: the screen under the header (phones: down to the bottom nav).
            display: 'flex',
            flexDirection: 'column',
            height: {
              xs: `max(240px, calc(100dvh - var(--recap-top, 200px) - ${MOBILE_NAV_HEIGHT}px - env(safe-area-inset-bottom) - ${GAP_ABOVE_NAV}px))`,
              sm: 'clamp(440px, calc(100dvh - var(--recap-top, 152px) - 32px), 800px)',
            },
            // The page keeps room for the nav plus 24px: cancel what the gap above the nav does not use.
            mb: { xs: `${GAP_ABOVE_NAV - 24}px`, sm: 0 },
            [LANDSCAPE]: { height: 'max(300px, calc(100dvh - 16px))' },
          }}
        >
          <Box
            role="region"
            aria-roledescription="carousel"
            aria-label={t('recap.carouselAria', { year })}
            sx={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              flex: 1,
              minHeight: 0,
              borderRadius: 3,
              border: `1px solid ${palette.border}`,
              overflow: 'hidden',
              background: `radial-gradient(90% 120% at 15% 0%, color-mix(in srgb, ${palette.primary} 20%, transparent), transparent 60%), radial-gradient(70% 90% at 100% 100%, color-mix(in srgb, ${palette.primary} 10%, transparent), transparent 70%), ${palette.surface}`,
            }}
          >
            {slide.background && <Box key={`${year}:${slide.id}:bg`}>{slide.background}</Box>}
            {slide.celebrate && <Confetti key={`${year}:${slide.id}:confetti`} />}

            {/* Story progress: one segment per slide; the current one fills over SLIDE_MS. */}
            <Box
              sx={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                zIndex: 2,
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                px: { xs: 1.5, md: 2 },
                pt: { xs: 0.25, sm: 0.75 },
              }}
            >
              {slides.map((item, itemIndex) => (
                <Box
                  key={item.id}
                  component="button"
                  type="button"
                  aria-label={t('recap.goToSlide', { number: itemIndex + 1, label: item.label })}
                  aria-current={itemIndex === current ? 'step' : undefined}
                  onClick={() => goTo(itemIndex)}
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    // Phones: a 36px tall hit area around the 4px segment.
                    py: { xs: 2, sm: 1 },
                    px: 0,
                    border: 'none',
                    background: 'none',
                    cursor: 'pointer',
                    '&:hover > span': { backgroundColor: 'rgba(255,255,255,0.32)' },
                  }}
                >
                  <Box
                    component="span"
                    sx={{
                      display: 'block',
                      height: 4,
                      borderRadius: 2,
                      overflow: 'hidden',
                      backgroundColor: 'rgba(255,255,255,0.18)',
                      transition: 'background-color 0.15s ease',
                    }}
                  >
                    <Box
                      component="span"
                      // Restart the fill whenever this slide becomes current again.
                      key={itemIndex === current ? `${year}:${current}` : 'idle'}
                      onAnimationEnd={itemIndex === current ? () => goTo(current + 1) : undefined}
                      sx={{
                        display: 'block',
                        height: '100%',
                        backgroundColor: palette.primary,
                        transformOrigin: 'left',
                        transform: itemIndex < current || (itemIndex === current && !autoplay) ? 'none' : 'scaleX(0)',
                        ...(itemIndex === current &&
                          autoplay && {
                            animation: `${fillBar} ${SLIDE_MS}ms linear forwards`,
                            animationPlayState: running ? 'running' : 'paused',
                          }),
                      }}
                    />
                  </Box>
                </Box>
              ))}
              {autoplay && (
                <IconButton
                  size="small"
                  aria-label={stopped ? t('recap.play') : t('recap.pause')}
                  aria-pressed={stopped}
                  onClick={togglePause}
                  sx={{ ml: 0.5, p: { xs: 1, sm: 0.25 }, color: palette.textOnDark }}
                >
                  {stopped ? <PlayArrowIcon fontSize="small" /> : <PauseIcon fontSize="small" />}
                </IconButton>
              )}
            </Box>

            <IconButton
              aria-label={t('recap.previousSlide')}
              onClick={() => goTo(current - 1)}
              disabled={current === 0}
              sx={{ ...arrowSx, display: { xs: 'none', sm: 'inline-flex' }, left: { sm: 8, md: 16 } }}
            >
              <ChevronLeftIcon />
            </IconButton>
            <IconButton
              aria-label={t('recap.nextSlide')}
              onClick={() => goTo(current + 1)}
              disabled={current === slides.length - 1}
              sx={{ ...arrowSx, display: { xs: 'none', sm: 'inline-flex' }, right: { sm: 8, md: 16 } }}
            >
              <ChevronRightIcon />
            </IconButton>

            {/* Tap / hold surface; text selection and the long-press menu would fight the hold. */}
            <Box
              ref={scroller}
              onPointerDown={(event) => {
                if (isNoTapTarget(event.target) || event.button !== 0) return;
                pressStart.current = Date.now();
                setHolding(true);
              }}
              onPointerUp={endHold}
              onPointerCancel={endHold}
              onPointerLeave={endHold}
              onClick={onSlideClick}
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
              onTouchCancel={() => (touchStart.current = null)}
              onContextMenu={(event) => holding && event.preventDefault()}
              sx={{
                position: 'relative',
                zIndex: 1,
                userSelect: 'none',
                WebkitTouchCallout: 'none',
                // The slide fills the stage; longer content scrolls inside it.
                flex: 1,
                minHeight: 0,
                overflowY: 'auto',
                maskImage: `linear-gradient(transparent ${edges.above ? 24 : 0}px, #000 ${edges.above ? 48 : 0}px, #000 calc(100% - ${edges.below ? 72 : 0}px), transparent)`,
                overscrollBehaviorY: 'contain',
                // Horizontal swipes belong to the slideshow, not to the browser's swipe-back / pull gestures.
                touchAction: 'pan-y',
                overscrollBehaviorX: 'none',
              }}
            >
              <Box
                key={`${year}:${slide.id}`}
                role="group"
                aria-roledescription="slide"
                aria-label={t('recap.slideAria', {
                  current: current + 1,
                  total: slides.length,
                  label: slide.label,
                })}
                sx={{
                  minHeight: '100%',
                  boxSizing: 'border-box',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'safe center',
                  px: { xs: 2, sm: 7, md: 12 },
                  pt: { xs: 4, md: 5 },
                  pb: { xs: 1.5, sm: 2 },
                  [LANDSCAPE]: { pt: 3, pb: 2 },
                  maxWidth: 1100,
                  mx: 'auto',
                  animation: `${direction > 0 ? slideInFromRight : slideInFromLeft} 0.35s ease`,
                  '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
                }}
              >
                {slide.content}
              </Box>
            </Box>
          </Box>

          {/* Phones: arrows + counter under the slide; sm+: counter with the navigation hint. */}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, mt: { xs: 1, sm: 1.5 }, flexShrink: 0 }}>
            <IconButton
              aria-label={t('recap.previousSlide')}
              onClick={() => goTo(current - 1)}
              disabled={current === 0}
              sx={{ ...rowArrowSx, display: { xs: 'inline-flex', sm: 'none' } }}
            >
              <ChevronLeftIcon />
            </IconButton>
            <Typography variant="caption" color="textSecondary" sx={{ textAlign: 'center', fontSize: { xs: '0.875rem', sm: '0.75rem' }, minWidth: { xs: 56, sm: 0 } }}>
              {current + 1} / {slides.length}
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}> · {t('recap.navHint')}</Box>
            </Typography>
            <IconButton
              aria-label={t('recap.nextSlide')}
              onClick={() => goTo(current + 1)}
              disabled={current === slides.length - 1}
              sx={{ ...rowArrowSx, display: { xs: 'inline-flex', sm: 'none' } }}
            >
              <ChevronRightIcon />
            </IconButton>
          </Box>
        </Box>
      )}
    </>
  );
}

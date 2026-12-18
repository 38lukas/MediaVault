'use client';

import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { keyframes } from '@emotion/react';
import { Alert, Box, IconButton, Typography } from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { buildRecapSlides } from '@/components/recap/slides/RecapSlides';
import { Confetti } from '@/components/recap/Confetti';
import { SectionDivider } from '@/components/common/SectionDivider';
import { RecapYearSelect } from '@/components/recap/RecapYearSelect';
import { ArrowBackIcon, ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayArrowIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useGetYearRecapQuery } from '@/redux/api';
import { useAppSelector } from '@/redux/hooks';
import { getApiErrorMessage } from '@/utils/apiError';
import { useLanguage, useT } from '@/i18n';
import { parseRecapYear, prefersReducedMotion } from '@/utils/recap';

const SLIDE_MS = 6000; // Autoplay time per slide.
const HOLD_MS = 250; // A press longer than this is a hold (pause), not a tap.
// Elements inside a slide that keep their own click; tapping them never changes slides.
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

const arrowSx = {
  position: 'absolute',
  top: '50%',
  transform: 'translateY(-50%)',
  zIndex: 2,
  width: 44,
  height: 44,
  color: palette.textOnDark,
  border: `1px solid ${palette.borderMuted}`,
  backgroundColor: 'rgba(0,0,0,0.45)',
  '&:hover': { backgroundColor: 'rgba(0,0,0,0.7)', borderColor: palette.borderStrong },
  '&.Mui-disabled': { opacity: 0.3, color: palette.textOnDark },
} as const;

// Year recap slideshow, story style: segmented progress bars with autoplay, tap left / right
// (or arrows / keyboard) to move, press and hold to pause.
export function YearRecap() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const username = useAppSelector((state) => state.auth.username);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const t = useT();
  const language = useLanguage();
  const year = parseRecapYear(searchParams.get('year'));
  const { data, isFetching, isError, error } = useGetYearRecapQuery(year, { skip: !username });
  const recap = data?.year === year ? data : undefined;

  // The slide index belongs to one year; switching years starts again at the first slide.
  const [position, setPosition] = useState({ year, index: 0, direction: 1 });
  const index = position.year === year ? position.index : 0;
  const direction = position.year === year ? position.direction : 1;

  // Autoplay: off with reduced motion; paused by the button / Space, while holding, or in a hidden tab.
  const [autoplay] = useState(() => !prefersReducedMotion());
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const pressStart = useRef(0);

  const slides = useMemo(
    () =>
      recap
        ? // Own recap says "Your"; friend view shows the friend's name.
          buildRecapSlides(
            recap,
            viewingAs ?? '',
            { onRestart: () => setPosition({ year, index: 0, direction: -1 }) },
            { t, language },
          )
        : [],
    [recap, viewingAs, year, t, language],
  );
  const current = Math.min(index, Math.max(slides.length - 1, 0));
  const slide = slides[current];
  const running = autoplay && !paused && !holding && !tabHidden;

  const goTo = (next: number) => {
    if (next < 0 || next >= slides.length || next === current) return;
    setPosition({ year, index: next, direction: next > current ? 1 : -1 });
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target) || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === ' ' && !isNoTapTarget(event.target)) {
        event.preventDefault();
        setPaused((value) => !value);
        return;
      }
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      const step = event.key === 'ArrowRight' ? 1 : -1;
      setPosition((prev) => {
        // Clamp like the rendered slide, in case a refetch left fewer slides.
        const at = Math.min(prev.year === year ? prev.index : 0, Math.max(slides.length - 1, 0));
        const next = at + step;
        return next >= 0 && next < slides.length ? { year, index: next, direction: step } : prev;
      });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [slides.length, year]);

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

  return (
    <>
      <SectionDivider
        label={t('recap.title')}
        startAction={
          <IconButton component={Link} href="/" size="small" aria-label={t('recap.backToProfile')} sx={{ p: 0.5 }}>
            <ArrowBackIcon fontSize="small" />
          </IconButton>
        }
        endAction={
          <RecapYearSelect
            year={year}
            years={data?.available_years}
            onChange={(next) => router.replace(`/recap?year=${next}`)}
          />
        }
      />

      {isError && <Alert severity="error">{getApiErrorMessage(error, t('recap.loadFailed'), t)}</Alert>}
      {!isError && !recap && isFetching && <Loader label={t('loading.recap')} />}

      {slide && (
        <Box>
          <Box
            role="region"
            aria-roledescription="carousel"
            aria-label={t('recap.carouselAria', { year })}
            sx={{
              position: 'relative',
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
                pt: 0.75,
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
                    py: 1,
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
                  aria-label={paused ? t('recap.play') : t('recap.pause')}
                  aria-pressed={paused}
                  onClick={() => setPaused((value) => !value)}
                  sx={{ ml: 0.5, p: 0.25, color: palette.textOnDark }}
                >
                  {paused ? <PlayArrowIcon fontSize="small" /> : <PauseIcon fontSize="small" />}
                </IconButton>
              )}
            </Box>

            <IconButton
              aria-label={t('recap.previousSlide')}
              onClick={() => goTo(current - 1)}
              disabled={current === 0}
              sx={{ ...arrowSx, left: { xs: 8, md: 16 } }}
            >
              <ChevronLeftIcon />
            </IconButton>
            <IconButton
              aria-label={t('recap.nextSlide')}
              onClick={() => goTo(current + 1)}
              disabled={current === slides.length - 1}
              sx={{ ...arrowSx, right: { xs: 8, md: 16 } }}
            >
              <ChevronRightIcon />
            </IconButton>

            {/* Tap / hold surface; text selection and the long-press menu would fight the hold. */}
            <Box
              onPointerDown={(event) => {
                if (isNoTapTarget(event.target) || event.button !== 0) return;
                pressStart.current = Date.now();
                setHolding(true);
              }}
              onPointerUp={endHold}
              onPointerCancel={endHold}
              onPointerLeave={endHold}
              onClick={onSlideClick}
              onContextMenu={(event) => holding && event.preventDefault()}
              sx={{ position: 'relative', zIndex: 1, userSelect: 'none', WebkitTouchCallout: 'none' }}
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
                  minHeight: { xs: 520, md: 560 },
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  px: { xs: 7, md: 12 },
                  py: { xs: 6, md: 7 },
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

          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 1.5 }}>
            {current + 1} / {slides.length} · {t('recap.navHint')}
          </Typography>
        </Box>
      )}
    </>
  );
}

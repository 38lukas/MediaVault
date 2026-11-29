'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { keyframes } from '@emotion/react';
import { Alert, Box, IconButton, Typography } from '@mui/material';
import { PageLoader } from '@/components/common/PageLoader';
import { buildReplaySlides } from '@/components/replay/ReplaySlides';
import { ReplayYearSelect } from '@/components/replay/ReplayYearSelect';
import { ArrowBackIcon, ChevronLeftIcon, ChevronRightIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useGetYearReplayQuery } from '@/redux/api';
import { useAppSelector } from '@/redux/hooks';
import { getApiErrorMessage } from '@/utils/apiError';
import { useLanguage, useT } from '@/i18n';
import { parseReplayYear } from '@/utils/replay';

const slideInFromRight = keyframes`
  from { opacity: 0; transform: translateX(32px); }
  to { opacity: 1; transform: none; }
`;
const slideInFromLeft = keyframes`
  from { opacity: 0; transform: translateX(-32px); }
  to { opacity: 1; transform: none; }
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

const arrowSx = {
  position: 'absolute',
  top: '50%',
  transform: 'translateY(-50%)',
  zIndex: 1,
  width: 44,
  height: 44,
  color: palette.textOnDark,
  border: `1px solid ${palette.borderMuted}`,
  backgroundColor: 'rgba(0,0,0,0.45)',
  '&:hover': { backgroundColor: 'rgba(0,0,0,0.7)', borderColor: palette.borderStrong },
  '&.Mui-disabled': { opacity: 0.3, color: palette.textOnDark },
} as const;

// Year replay slideshow: one slide at a time, arrows (buttons or keyboard) to move between them.
export function YearReplay() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const username = useAppSelector((state) => state.auth.username);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const t = useT();
  const language = useLanguage();
  const year = parseReplayYear(searchParams.get('year'));
  const { data, isFetching, isError, error } = useGetYearReplayQuery(year, { skip: !username });
  const replay = data?.year === year ? data : undefined;

  // The slide index belongs to one year; switching years starts again at the first slide.
  const [position, setPosition] = useState({ year, index: 0, direction: 1 });
  const index = position.year === year ? position.index : 0;
  const direction = position.year === year ? position.direction : 1;

  const slides = useMemo(
    () =>
      replay
        ? // Own replay says "Your"; friend view shows the friend's name.
          buildReplaySlides(
            replay,
            viewingAs ?? '',
            { onRestart: () => setPosition({ year, index: 0, direction: -1 }) },
            { t, language },
          )
        : [],
    [replay, viewingAs, year, t, language],
  );
  const current = Math.min(index, Math.max(slides.length - 1, 0));
  const slide = slides[current];

  const goTo = (next: number) => {
    if (next < 0 || next >= slides.length || next === current) return;
    setPosition({ year, index: next, direction: next > current ? 1 : -1 });
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target) || event.altKey || event.ctrlKey || event.metaKey) return;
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

  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2, mt: 1 }}>
        <IconButton component={Link} href="/" size="small" aria-label={t('replay.backToProfile')} sx={{ p: 0.5 }}>
          <ArrowBackIcon fontSize="small" />
        </IconButton>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, letterSpacing: 0.4, whiteSpace: 'nowrap' }}>
          {t('replay.title')}
        </Typography>
        <ReplayYearSelect
          id="replay-page-year"
          year={year}
          years={data?.available_years}
          onChange={(next) => router.replace(`/replay?year=${next}`)}
        />
        <Box sx={{ flex: 1, height: '1px', backgroundColor: palette.borderStrong }} />
      </Box>

      {isError && <Alert severity="error">{getApiErrorMessage(error, t('replay.loadFailed'), t)}</Alert>}
      {!isError && !replay && isFetching && <PageLoader />}

      {slide && (
        <Box>
          <Box
            role="region"
            aria-roledescription="carousel"
            aria-label={t('replay.carouselAria', { year })}
            sx={{
              position: 'relative',
              borderRadius: 3,
              border: `1px solid ${palette.border}`,
              overflow: 'hidden',
              background: `radial-gradient(90% 120% at 15% 0%, color-mix(in srgb, ${palette.primary} 20%, transparent), transparent 60%), radial-gradient(70% 90% at 100% 100%, color-mix(in srgb, ${palette.primary} 10%, transparent), transparent 70%), ${palette.surface}`,
            }}
          >
            <IconButton
              aria-label={t('replay.previousSlide')}
              onClick={() => goTo(current - 1)}
              disabled={current === 0}
              sx={{ ...arrowSx, left: { xs: 8, md: 16 } }}
            >
              <ChevronLeftIcon />
            </IconButton>
            <IconButton
              aria-label={t('replay.nextSlide')}
              onClick={() => goTo(current + 1)}
              disabled={current === slides.length - 1}
              sx={{ ...arrowSx, right: { xs: 8, md: 16 } }}
            >
              <ChevronRightIcon />
            </IconButton>

            <Box
              key={`${year}:${slide.id}`}
              role="group"
              aria-roledescription="slide"
              aria-label={t('replay.slideAria', {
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
                py: { xs: 5, md: 6 },
                maxWidth: 1100,
                mx: 'auto',
                animation: `${direction > 0 ? slideInFromRight : slideInFromLeft} 0.35s ease`,
                '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
              }}
            >
              {slide.content}
            </Box>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mt: 2 }}>
            {slides.map((item, itemIndex) => (
              <Box
                key={item.id}
                component="button"
                type="button"
                aria-label={t('replay.goToSlide', { number: itemIndex + 1, label: item.label })}
                aria-current={itemIndex === current ? 'step' : undefined}
                onClick={() => goTo(itemIndex)}
                sx={{
                  width: itemIndex === current ? 24 : 8,
                  height: 8,
                  p: 0,
                  border: 'none',
                  borderRadius: 4,
                  cursor: 'pointer',
                  backgroundColor: itemIndex === current ? palette.primary : palette.borderStrong,
                  transition: 'width 0.2s ease, background-color 0.2s ease',
                }}
              />
            ))}
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 1 }}>
            {current + 1} / {slides.length} · {t('replay.navHint')}
          </Typography>
        </Box>
      )}
    </>
  );
}

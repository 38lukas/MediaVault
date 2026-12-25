'use client';

import { useEffect, useRef, useState } from 'react';
import { Box, Button, ButtonBase, Dialog, DialogActions, DialogContent, IconButton, LinearProgress, Typography } from '@mui/material';
import { DialogHeader } from '@/components/common/DialogHeader';
import { MediaCover } from '@/components/media/MediaCover';
import { RarityFrame } from '@/components/media/RarityFrame';
import { useT } from '@/i18n';
import { getQuestionCount } from '@/lib/devicePrefs';
import { ChevronLeftIcon, ChevronRightIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { RARITY, rarityOf, type Rarity } from '@/lib/rarity';
import { drawQuestions, rarityFromAnswers, type Answer, type Question } from '@/lib/ratingQuestions';
import { useCloseOnBack } from '@/lib/useCloseOnBack';
import { useIsLow, useIsMobile } from '@/lib/useIsMobile';
import { useAppSelector } from '@/redux/hooks';
import { formatMediaTitle } from '@/types/media';

const STILL = '@media (prefers-reduced-motion: reduce)';
const ANSWER_HEIGHT = 52;
// Long enough to see the chosen answer light up.
const NEXT_DELAY = 180;

interface RatingQuizProps {
  open: boolean;
  // Closed without a result.
  onClose: () => void;
  // Offers to go on without a rating.
  onSkip?: () => void;
  onDone: (rating: number) => void;
}

// Questions about the title in the dialog. The rarity stays face down until the user turns the card.
export function RatingQuiz({ open, onClose, onSkip, onDone }: RatingQuizProps) {
  const isMobile = useIsMobile();
  const isLow = useIsLow();
  useCloseOnBack(open, onClose);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      fullScreen={isMobile || isLow}
      maxWidth="xs"
      // One height for questions and card, so nothing moves in between.
      slotProps={{ paper: { sx: { height: isMobile || isLow ? undefined : 'min(660px, 92vh)' } } }}
    >
      <Quiz onClose={onClose} onSkip={onSkip} onDone={onDone} />
    </Dialog>
  );
}

function Quiz({ onClose, onSkip, onDone }: Omit<RatingQuizProps, 'open'>) {
  const t = useT();
  const language = useAppSelector((state) => state.settings.language);
  const form = useAppSelector((state) => state.mediaModal.form);
  const [drawn] = useState(() => drawQuestions(form.mediaType, getQuestionCount()));
  const [extra, setExtra] = useState(0);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [index, setIndex] = useState(0);
  const [rarity, setRarity] = useState<Rarity | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const questions: Question[] = [...drawn.round, ...drawn.more.slice(0, extra)];
  // Past the last question lies the card.
  const question = questions.at(index);
  const answered = Object.keys(answers).length;
  const firstOpen = questions.findIndex((_, position) => !answers[position]);
  const title = formatMediaTitle(form.title.trim(), form.hideSeasonName ? null : form.seasonName);

  const choose = (answer: Answer) => {
    // A second tap before the next question belongs to this one.
    window.clearTimeout(timer.current);
    setAnswers({ ...answers, [index]: answer });
    timer.current = window.setTimeout(() => setIndex(index + 1), NEXT_DELAY);
  };
  const goTo = (position: number) => {
    window.clearTimeout(timer.current);
    setIndex(position);
  };
  // Questions left open do not count.
  const reveal = () =>
    setRarity(
      rarityFromAnswers(
        questions.flatMap((asked, position) =>
          answers[position] ? [{ question: asked, answer: answers[position] }] : [],
        ),
      ),
    );
  const finish = () => {
    if (!rarity) return;
    // A title that already has this rarity keeps its exact rating.
    onDone(form.rating != null && rarityOf(form.rating) === rarity ? form.rating : RARITY[rarity].saves);
  };

  return (
    <>
      <DialogHeader title={title} onClose={onClose} />
      <LinearProgress
        variant="determinate"
        aria-label={t('quiz.progress')}
        value={(answered / questions.length) * 100}
        sx={{ mx: 3, borderRadius: 1, flexShrink: 0 }}
      />
      {question ? (
        <DialogContent>
          <Typography
            component="h3"
            aria-live="polite"
            sx={{ minHeight: 84, display: 'flex', alignItems: 'center', fontSize: '1.2rem', fontWeight: 600, lineHeight: 1.35 }}
          >
            {question[language]}
          </Typography>
          <Box sx={{ display: 'grid', gap: 1, mt: 1 }}>
            {question.answers.map((answer) => {
              const chosen = answers[index] === answer;
              return (
                <ButtonBase
                  key={`${index}:${answer.icon}`}
                  aria-pressed={chosen}
                  onClick={() => choose(answer)}
                  sx={{
                    justifyContent: 'flex-start',
                    gap: 1.5,
                    height: ANSWER_HEIGHT,
                    px: 1.75,
                    borderRadius: 2,
                    border: `1px solid ${chosen ? palette.primary : palette.borderSubtle}`,
                    backgroundColor: palette.fieldBg,
                    fontFamily: 'inherit',
                    fontSize: '0.9375rem',
                    lineHeight: 1.25,
                    textAlign: 'left',
                    transition: 'border-color 150ms',
                    '@media (hover: hover)': { '&:hover': { borderColor: palette.primary } },
                    '&.Mui-focusVisible': { outline: `2px solid ${palette.primary}`, outlineOffset: 2 },
                  }}
                >
                  <Box component="span" aria-hidden sx={{ width: 28, flexShrink: 0, fontSize: '1.4rem', textAlign: 'center' }}>
                    {answer.icon}
                  </Box>
                  {answer[language]}
                </ButtonBase>
              );
            })}
          </Box>
        </DialogContent>
      ) : (
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'safe center' }}>
          <FlipCard rarity={rarity} title={title} />
          <Typography
            aria-live="polite"
            sx={{ mt: 3, height: 40, fontSize: '1.6rem', fontWeight: 700, color: rarity ? RARITY[rarity].ink : undefined }}
          >
            {rarity && t(`rating.rarity.${rarity}`)}
          </Typography>
          <Typography variant="body2" sx={{ height: 20, color: 'text.secondary' }}>
            {!rarity && t('quiz.answered', { count: answered, total: questions.length })}
          </Typography>
        </DialogContent>
      )}
      <DialogActions sx={{ px: 3, pb: 2.5, '& .MuiButton-root': { minHeight: { xs: 44, sm: 40 } } }}>
        {question ? (
          <>
            <Box sx={{ display: 'flex', alignItems: 'center', mr: 'auto', ml: -1 }}>
              <IconButton aria-label={t('quiz.back')} onClick={() => goTo(index - 1)} disabled={index === 0}>
                <ChevronLeftIcon />
              </IconButton>
              <Typography variant="body2" sx={{ minWidth: 52, textAlign: 'center', color: 'text.secondary' }}>
                {index + 1} / {questions.length}
              </Typography>
              <IconButton aria-label={t('quiz.next')} onClick={() => goTo(index + 1)}>
                <ChevronRightIcon />
              </IconButton>
            </Box>
            {onSkip && <Button onClick={onSkip}>{t('quiz.skip')}</Button>}
          </>
        ) : rarity ? (
          <Button variant="contained" onClick={finish} autoFocus>
            {t('quiz.done')}
          </Button>
        ) : (
          <>
            <IconButton aria-label={t('quiz.back')} onClick={() => goTo(questions.length - 1)} sx={{ mr: 'auto', ml: -1 }}>
              <ChevronLeftIcon />
            </IconButton>
            {firstOpen >= 0 ? (
              <Button onClick={() => goTo(firstOpen)}>{t('quiz.open')}</Button>
            ) : (
              <Button onClick={() => setExtra(extra + 1)} disabled={extra >= drawn.more.length}>
                {t('quiz.more')}
              </Button>
            )}
            <Button variant="contained" onClick={reveal} disabled={answered === 0}>
              {t('quiz.reveal')}
            </Button>
          </>
        )}
      </DialogActions>
    </>
  );
}

// The title as a card, face down until it has a rarity.
function FlipCard({ rarity, title }: { rarity: Rarity | null; title: string }) {
  const posterUrl = useAppSelector((state) => state.mediaModal.form.posterUrl);
  const mediaType = useAppSelector((state) => state.mediaModal.form.mediaType);
  const face = { position: 'absolute', inset: 0, borderRadius: 'var(--card-radius)', backfaceVisibility: 'hidden' } as const;
  return (
    <Box aria-hidden sx={{ '--card-radius': '14px', width: 200, flexShrink: 0, perspective: 1100 }}>
      <Box
        sx={{
          position: 'relative',
          aspectRatio: '2 / 3',
          transformStyle: 'preserve-3d',
          transform: rarity ? 'none' : 'rotateY(180deg)',
          transition: 'transform 900ms cubic-bezier(0.3, 0.9, 0.3, 1)',
          [STILL]: { transition: 'none' },
        }}
      >
        <Box sx={face}>
          {rarity && <RarityFrame rarity={rarity} />}
          <Box sx={{ position: 'absolute', inset: 0, borderRadius: 'inherit', overflow: 'hidden' }}>
            <MediaCover src={posterUrl.trim()} title={title} mediaType={mediaType} decorative />
          </Box>
        </Box>
        <Box
          sx={{
            ...face,
            transform: 'rotateY(180deg)',
            display: 'grid',
            placeItems: 'center',
            border: `2px solid ${palette.primary}`,
            background: `radial-gradient(circle, ${palette.borderMuted}, ${palette.surface})`,
            color: palette.primary,
            fontSize: '4rem',
            fontWeight: 800,
          }}
        >
          ?
        </Box>
      </Box>
    </Box>
  );
}

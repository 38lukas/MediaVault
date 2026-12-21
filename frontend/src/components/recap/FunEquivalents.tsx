'use client';

import { useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { useLocale, useT } from '@/i18n';
import { richText } from '@/i18n/rich';
import { palette } from '@/lib/palette';
import { funKey, pickFunEquivalents } from '@/utils/funEquivalents';
import { stagger } from './slides/SlideParts';

// "In that time you could also have…": three silly comparisons for the year's hours, with a dice to reroll.
export function FunEquivalents({ totalMinutes, seed }: { totalMinutes: number; seed: number }) {
  const t = useT();
  const locale = useLocale();
  const [round, setRound] = useState(0);
  const picks = pickFunEquivalents(totalMinutes, seed + round * 7919);
  if (picks.length === 0) return null;
  // On slide entry the block follows the (up to five) stats above it; a reroll fades in right away.
  const first = round === 0 ? 7 : 0;

  const format = (times: number) =>
    times < 10
      ? times.toLocaleString(locale, { maximumFractionDigits: 1 })
      : Math.round(times).toLocaleString(locale);

  return (
    <Box sx={{ mt: { xs: 2, md: 4 }, width: '100%' }}>
      <Typography
        variant="overline"
        sx={{ display: 'block', textAlign: 'center', color: 'text.secondary', fontWeight: 700, letterSpacing: 1.5, ...stagger(6) }}
      >
        {t('recap.fun.heading')}
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: { xs: 1, md: 1.5 }, mt: 1 }}>
        {picks.map(({ item, times }, index) => (
          <Box
            key={`${round}:${item.id}`}
            sx={{
              flex: '1 1 14rem',
              minWidth: 0,
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              px: 2,
              py: { xs: 1, md: 1.5 },
              borderRadius: 2,
              border: `1px solid ${palette.borderSubtle}`,
              backgroundColor: 'rgba(0,0,0,0.25)',
              // Phones: two comparisons are enough.
              '&:nth-of-type(3)': { display: { xs: 'none', md: 'flex' } },
              ...stagger(first + index),
            }}
          >
            <Box component="span" aria-hidden sx={{ fontSize: { xs: '1.6rem', md: '1.9rem' }, lineHeight: 1 }}>
              {item.emoji}
            </Box>
            <Typography sx={{ fontWeight: 600, lineHeight: 1.35 }}>
              {richText(t(funKey(item)), {
                count: (
                  <Box component="span" sx={{ color: palette.primary, fontWeight: 800 }}>
                    {format(times)}
                  </Box>
                ),
              })}
            </Typography>
          </Box>
        ))}
      </Box>
      <Box sx={{ textAlign: 'center', mt: { xs: 0.5, md: 1.5 }, ...stagger(10) }}>
        <Button size="small" color="inherit" onClick={() => setRound((value) => value + 1)} sx={{ color: 'text.secondary', minHeight: 40 }}>
          🎲 {t('recap.fun.shuffle')}
        </Button>
      </Box>
    </Box>
  );
}

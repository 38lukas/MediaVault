'use client';

import { useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { useLocale, useT } from '@/i18n';
import { richText } from '@/i18n/rich';
import { palette } from '@/lib/palette';
import { funKey, pickFunEquivalents } from '@/utils/funEquivalents';

// "In that time you could also have…": three silly comparisons for the year's hours, with a dice to reroll.
export function FunEquivalents({ totalMinutes, seed }: { totalMinutes: number; seed: number }) {
  const t = useT();
  const locale = useLocale();
  const [round, setRound] = useState(0);
  const picks = pickFunEquivalents(totalMinutes, seed + round * 7919);
  if (picks.length === 0) return null;

  const format = (times: number) =>
    times < 10
      ? times.toLocaleString(locale, { maximumFractionDigits: 1 })
      : Math.round(times).toLocaleString(locale);

  return (
    <Box sx={{ mt: 4, width: '100%' }}>
      <Typography
        variant="overline"
        sx={{ display: 'block', textAlign: 'center', color: 'text.secondary', fontWeight: 700, letterSpacing: 1.5 }}
      >
        {t('recap.fun.heading')}
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 1 }}>
        {picks.map(({ item, times }) => (
          <Box
            key={`${round}:${item.id}`}
            sx={{
              flex: '1 1 14rem',
              minWidth: 0,
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              px: 2,
              py: 1.5,
              borderRadius: 2,
              border: `1px solid ${palette.borderSubtle}`,
              backgroundColor: 'rgba(0,0,0,0.25)',
              '@keyframes funIn': { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'none' } },
              animation: 'funIn 0.35s ease both',
              '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
            }}
          >
            <Box component="span" aria-hidden sx={{ fontSize: '1.9rem', lineHeight: 1 }}>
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
      <Box sx={{ textAlign: 'center', mt: 1.5 }}>
        <Button size="small" color="inherit" onClick={() => setRound((value) => value + 1)} sx={{ color: 'text.secondary' }}>
          🎲 {t('recap.fun.shuffle')}
        </Button>
      </Box>
    </Box>
  );
}

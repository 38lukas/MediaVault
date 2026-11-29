'use client';

import { createElement, useState } from 'react';
import { keyframes } from '@emotion/react';
import { Box, ButtonBase } from '@mui/material';
import { palette } from '@/lib/palette';
import { kindIcon, RARITY_STYLE } from '../catalog';
import { useUnlockSecret } from '../SecretAchievements';

export const crack = keyframes({
  '0%': { transform: 'scale(1) rotate(0deg)' },
  '30%': { transform: 'scale(1.4) rotate(-15deg)' },
  '60%': { transform: 'scale(1.3) rotate(12deg)' },
  '100%': { transform: 'scale(1) rotate(0deg)' },
});

// The easter egg: barely visible at the bottom of the page.
export function HiddenEgg({ found }: { found: boolean }) {
  const unlockSecret = useUnlockSecret();
  const [cracked, setCracked] = useState(false);
  return (
    <Box sx={{ display: 'flex', justifyContent: 'flex-end', pt: 2 }}>
      <ButtonBase
        aria-hidden
        tabIndex={-1}
        onClick={() => {
          setCracked(true);
          unlockSecret('easter_egg');
        }}
        sx={{
          p: 0.5,
          borderRadius: '50%',
          opacity: found || cracked ? 0.5 : 0.06,
          color: found || cracked ? RARITY_STYLE.Gold.ink : palette.textOnDark,
          transition: 'opacity 0.4s ease',
          '&:hover': { opacity: found || cracked ? 1 : 0.25 },
        }}
      >
        {createElement(kindIcon('easter_egg'), {
          sx: { fontSize: 16, animation: cracked ? `${crack} 0.6s ease` : undefined },
        })}
      </ButtonBase>
    </Box>
  );
}

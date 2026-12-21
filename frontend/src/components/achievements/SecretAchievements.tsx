'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { keyframes } from '@emotion/react';
import { Box, Slide, Snackbar, Typography } from '@mui/material';
import { useT } from '@/i18n';
import { palette } from '@/lib/palette';
import { MOBILE_NAV_HEIGHT } from '@/lib/theme';
import { useUnlockSecretMutation } from '@/redux/api';
import type { SecretUnlock } from '@/redux/api/profileEndpoints';
import { useAppSelector } from '@/redux/hooks';
import { AchievementBadge } from './AchievementBadge';
import { kindIcon, RARITY_STYLE, tierName } from './catalog';

// Easter eggs the app reports itself (backend UI_SECRETS).
export type UiSecret =
  | 'konami'
  | 'vault_cracker'
  | 'night_owl'
  | 'mirror'
  | 'curious'
  | 'easter_egg'
  | 'fate'
  | 'leet'
  | 'afk'
  | 'vault_whisperer';

// Key sequences typed anywhere outside text fields.
const SEQUENCES: { secret: UiSecret; keys: string[] }[] = [
  {
    secret: 'konami',
    keys: ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'],
  },
  { secret: 'vault_whisperer', keys: [...'mediavault'] },
];

const UnlockContext = createContext<(secret: UiSecret) => void>(() => {});

// Report a found easter egg. No-op while viewing a friend.
export function useUnlockSecret(): (secret: UiSecret) => void {
  return useContext(UnlockContext);
}

const pop = keyframes({
  '0%': { transform: 'scale(0.4) rotate(-20deg)', opacity: 0 },
  '60%': { transform: 'scale(1.15) rotate(6deg)', opacity: 1 },
  '100%': { transform: 'scale(1) rotate(0deg)' },
});

// Provides useUnlockSecret, listens for app-wide easter eggs and shows the unlock toast.
export function SecretAchievements({ children }: { children: ReactNode }) {
  const t = useT();
  const username = useAppSelector((state) => state.auth.username);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const [unlockSecret] = useUnlockSecretMutation();
  const [toast, setToast] = useState<SecretUnlock | null>(null);
  const reported = useRef(new Set<string>());

  const unlock = useCallback(
    (secret: UiSecret) => {
      if (!username || viewingAs || reported.current.has(secret)) return;
      reported.current.add(secret);
      unlockSecret(secret)
        .unwrap()
        .then((result) => result.new && setToast(result))
        .catch(() => reported.current.delete(secret));
    },
    [username, viewingAs, unlockSecret],
  );

  // Konami code and the vault's name.
  useEffect(() => {
    const positions = SEQUENCES.map(() => 0);
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, [contenteditable="true"]')) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      SEQUENCES.forEach(({ secret, keys }, i) => {
        positions[i] = key === keys[positions[i]] ? positions[i] + 1 : key === keys[0] ? 1 : 0;
        if (positions[i] === keys.length) {
          positions[i] = 0;
          unlock(secret);
        }
      });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [unlock]);

  // Opened in the small hours.
  useEffect(() => {
    const hour = new Date().getHours();
    if (hour >= 2 && hour < 5) unlock('night_owl');
  }, [unlock]);

  const style = toast ? RARITY_STYLE[toast.rarity] : null;

  return (
    <UnlockContext.Provider value={unlock}>
      {children}
      <Snackbar
        open={toast !== null}
        autoHideDuration={6000}
        onClose={(_, reason) => reason !== 'clickaway' && setToast(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        sx={{ bottom: { xs: `calc(${MOBILE_NAV_HEIGHT}px + env(safe-area-inset-bottom) + 8px)`, sm: 24 } }}
        slots={{ transition: Slide }}
      >
        <Box
          role="status"
          onClick={() => setToast(null)}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            pl: 1.5,
            pr: 3,
            py: 1.5,
            minWidth: { xs: 0, sm: 300 },
            width: { xs: 'calc(100vw - 24px)', sm: 'auto' },
            boxSizing: 'border-box',
            borderRadius: 3,
            cursor: 'pointer',
            backgroundColor: 'rgba(20,20,24,0.96)',
            border: `1px solid ${style ? `${style.ink}66` : palette.border}`,
            boxShadow: style ? `0 10px 40px rgba(0,0,0,0.6), 0 0 24px ${style.ink}33` : undefined,
          }}
        >
          {toast && (
            <>
              <Box sx={{ animation: `${pop} 0.6s ease-out` }}>
                <AchievementBadge rarity={toast.rarity} icon={kindIcon(toast.id)} size={56} />
              </Box>
              <Box>
                <Typography
                  variant="overline"
                  sx={{ display: 'block', lineHeight: 1.4, letterSpacing: 1.2, color: style?.ink }}
                >
                  {t('achievements.secretUnlocked')}
                </Typography>
                <Typography sx={{ fontWeight: 900, fontSize: '1.05rem', lineHeight: 1.2 }}>
                  {tierName(t, toast.id, 0)}
                </Typography>
              </Box>
            </>
          )}
        </Box>
      </Snackbar>
    </UnlockContext.Provider>
  );
}

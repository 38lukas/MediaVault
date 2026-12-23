'use client';

import { FormEvent, useState } from 'react';
import NextLink from 'next/link';
import {
  Alert,
  Box,
  Button,
  Link,
  Paper,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { LANGUAGES, LANGUAGE_NAMES, isLanguage, useLanguage, useT } from '@/i18n';
import { LogoMark } from '@/components/layout/LogoMark';
import { palette } from '@/lib/palette';
import { useIsMobile } from '@/lib/useIsMobile';
import { useAppDispatch } from '@/redux/hooks';
import { setUsername } from '@/redux/slices/authSlice';
import { setLanguage } from '@/redux/slices/settingsSlice';
import { useLoginMutation, useRegisterMutation } from '@/redux/api';
import { getApiErrorMessage } from '@/utils/apiError';

const MIN_PASSWORD_LENGTH = 8; // Must match MIN_PASSWORD_LENGTH in backend app/core/security.py.

// Full-page sign-in / sign-up form shown before the library is accessible.
export function LoginForm() {
  const dispatch = useAppDispatch();
  const t = useT();
  const isMobile = useIsMobile();
  const language = useLanguage();
  const [login, loginState] = useLoginMutation();
  const [register, registerState] = useRegisterMutation();
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [username, setUsernameField] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const isSignUp = mode === 'signUp';
  const activeState = isSignUp ? registerState : loginState;
  const errorMessage = getApiErrorMessage(
    activeState.error,
    isSignUp ? t('auth.signUpFailed') : t('auth.loginFailed'),
    t,
  );
  const passwordTooShort = isSignUp && password.length > 0 && password.length < MIN_PASSWORD_LENGTH;
  const passwordsMismatch = isSignUp && confirmPassword.length > 0 && confirmPassword !== password;
  const canSubmit =
    Boolean(username.trim()) &&
    Boolean(password) &&
    (!isSignUp || (password.length >= MIN_PASSWORD_LENGTH && confirmPassword === password));

  const switchMode = () => {
    setMode(isSignUp ? 'signIn' : 'signUp');
    setConfirmPassword('');
    loginState.reset();
    registerState.reset();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = username.trim();
    if (!canSubmit) return;

    try {
      const submit = isSignUp ? register : login;
      const user = await submit({ username: trimmed, password }).unwrap();
      dispatch(setUsername({ username: user.username, token: user.access_token }));
    } catch {
    }
  };

  return (
    <Box
      sx={{
        minHeight: ['70vh', '70dvh'],
        display: 'flex',
        alignItems: { xs: 'flex-start', sm: 'center' },
        justifyContent: 'center',
      }}
    >
      <Stack spacing={{ xs: 2, sm: 3 }} sx={{ width: '100%', maxWidth: 400, alignItems: 'center', pt: { xs: 1, sm: 0 } }}>
        <Typography
          variant="h3"
          component="h1"
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4em',
            fontWeight: 800,
            color: palette.primary,
            textAlign: 'center',
            letterSpacing: 0.5,
            fontSize: { xs: '2.25rem', sm: '3rem' },
          }}
        >
          <LogoMark />
          MediaVault
        </Typography>

        <Paper
          component="form"
          onSubmit={handleSubmit}
          sx={{
            width: '100%',
            p: { xs: 2.5, sm: 4 },
            borderRadius: 3,
            backgroundImage: 'none',
            backgroundColor: palette.surface,
            border: `1px solid ${palette.border}`,
          }}
        >
          <Stack spacing={2.5}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                {isSignUp ? t('auth.createAccount') : t('auth.signIn')}
              </Typography>
            </Box>

            {activeState.isError && <Alert severity="error">{errorMessage}</Alert>}

            <TextField
              required
              label={t('auth.username')}
              value={username}
              onChange={(e) => setUsernameField(e.target.value)}
              autoComplete="username"
              autoFocus={!isMobile}
              fullWidth
            />
            <TextField
              required
              label={t('auth.password')}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              error={passwordTooShort}
              helperText={
                passwordTooShort
                  ? t('auth.passwordTooShort', { count: MIN_PASSWORD_LENGTH })
                  : undefined
              }
              fullWidth
            />
            {isSignUp && (
              <TextField
                required
                label={t('auth.confirmPassword')}
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                error={passwordsMismatch}
                helperText={passwordsMismatch ? t('auth.passwordsDontMatch') : undefined}
                fullWidth
              />
            )}

            <Button
              type="submit"
              variant="contained"
              disabled={activeState.isLoading || !canSubmit}
              fullWidth
            >
              {isSignUp
                ? registerState.isLoading
                  ? t('auth.creatingAccount')
                  : t('auth.createAccount')
                : loginState.isLoading
                  ? t('auth.signingIn')
                  : t('auth.signIn')}
            </Button>
            <Button variant="text" onClick={switchMode} sx={{ minHeight: 40 }}>
              {isSignUp ? t('auth.switchToSignIn') : t('auth.switchToSignUp')}
            </Button>
          </Stack>
        </Paper>

        <ToggleButtonGroup
          exclusive
          size="small"
          value={language}
          aria-label={t('auth.language')}
          onChange={(_event, value: unknown) => {
            if (isLanguage(value)) dispatch(setLanguage(value));
          }}
        >
          {LANGUAGES.map((code) => (
            <ToggleButton key={code} value={code} sx={{ px: 2, minHeight: 40, textTransform: 'none' }}>
              {LANGUAGE_NAMES[code]}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>

        <Link component={NextLink} href="/privacy" variant="body2" color="text.secondary" underline="hover" sx={{ py: 1 }}>
          {t('privacy.title')}
        </Link>
      </Stack>
    </Box>
  );
}

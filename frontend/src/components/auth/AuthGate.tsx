'use client';

import { useEffect, type ReactNode } from 'react';
import { Container } from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { useT } from '@/i18n';
import { AppPreloader } from '../layout/AppPreloader';
import { FriendViewWatcher } from '../layout/FriendViewWatcher';
import { LibraryMemory } from '../library/LibraryMemory';
import { LoginForm } from './LoginForm';
import { useStartPage } from '@/lib/useStartPage';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { AUTH_STORAGE_KEY, AUTH_TOKEN_STORAGE_KEY, VIEWING_STORAGE_KEY, hydrateAuth } from '@/redux/slices/authSlice';

// Restores auth from localStorage, then shows login or children.
export function AuthGate({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const t = useT();
  const username = useAppSelector((state) => state.auth.username);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const hydrated = useAppSelector((state) => state.auth.hydrated);

  const openingStartPage = useStartPage(username != null, viewingAs);

  useEffect(() => {
    const storedUsername = localStorage.getItem(AUTH_STORAGE_KEY);
    const storedToken = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    if (storedUsername && storedToken) {
      dispatch(hydrateAuth({ username: storedUsername, token: storedToken, viewingAs: sessionStorage.getItem(VIEWING_STORAGE_KEY) }));
    } else {
      // Sessions from before login tokens only stored a username: log in again.
      localStorage.removeItem(AUTH_STORAGE_KEY);
      localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      dispatch(hydrateAuth(null));
    }
  }, [dispatch]);

  if (!hydrated) return <Loader size="screen" label={t('loading.connecting')} />;

  if (username) {
    return (
      <>
        <LibraryMemory username={username} />
        <FriendViewWatcher />
        <AppPreloader username={username} viewingAs={viewingAs} hold={openingStartPage}>
          {children}
        </AppPreloader>
      </>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, sm: 4 } }}>
      <LoginForm />
    </Container>
  );
}

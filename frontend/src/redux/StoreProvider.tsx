'use client';

import { ThemeProvider, CssBaseline } from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { Provider } from 'react-redux';
import { makeStore, type AppStore } from './store';
import { useAppDispatch, useAppSelector } from './hooks';
import { parseCardDetails, setCardDetails, setLanguage, setParticles, setPrimaryColor } from './slices/settingsSlice';
import { createMediaVaultTheme } from '@/lib/theme';
import { PROFILE_BACKGROUNDS } from '@/types/profile';
import { LANGUAGE_STORAGE_KEY, browserLanguage, isLanguage } from '@/i18n/language';

const PRIMARY_COLOR_STORAGE_KEY = 'media-vault-primary-color';
const CARD_DETAILS_STORAGE_KEY = 'media-vault-card-details';
const PARTICLES_STORAGE_KEY = 'media-vault-particles';

// Checks if a value is a valid hex color.
function isHexColor(value: string): boolean {
  return /^#[\da-f]{6}$/i.test(value);
}

// Calculates the contrast color for a given hex color.
function getContrastColor(hexColor: string): string {
  const channels = [1, 3, 5].map((offset) =>
    Number.parseInt(hexColor.slice(offset, offset + 2), 16) / 255,
  );
  const linearChannels = channels.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  const luminance =
    0.2126 * linearChannels[0] +
    0.7152 * linearChannels[1] +
    0.0722 * linearChannels[2];

  return luminance > 0.179 ? '#0a0a0a' : '#ffffff';
}

// Provides the dark MUI theme to the App Router tree.
function RuntimeThemeProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const primaryColor = useAppSelector((state) => state.settings.primaryColor);
  const [storedColorLoaded, setStoredColorLoaded] = useState(false);
  const primaryContrast = getContrastColor(primaryColor);
  const theme = useMemo(
    () => createMediaVaultTheme(primaryColor, primaryContrast),
    [primaryColor, primaryContrast],
  );

  useEffect(() => {
    try {
      const storedColor = window.localStorage.getItem(PRIMARY_COLOR_STORAGE_KEY);
      if (storedColor && isHexColor(storedColor)) {
        dispatch(setPrimaryColor(storedColor));
      }
    } finally {
      setStoredColorLoaded(true);
    }
  }, [dispatch]);

  useEffect(() => {
    document.documentElement.style.setProperty('--media-vault-primary', primaryColor);
    document.documentElement.style.setProperty(
      '--media-vault-primary-contrast',
      primaryContrast,
    );
    if (storedColorLoaded) {
      window.localStorage.setItem(PRIMARY_COLOR_STORAGE_KEY, primaryColor);
    }
  }, [primaryColor, primaryContrast, storedColorLoaded]);

  return (
    <ThemeProvider theme={theme}>
      <LanguageSync />
      <CardDetailsSync />
      <ParticlesSync />
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}

// Loads the UI language (saved choice, else the browser's) and keeps localStorage and <html lang> in sync.
function LanguageSync() {
  const dispatch = useAppDispatch();
  const language = useAppSelector((state) => state.settings.language);
  const [storedLanguageLoaded, setStoredLanguageLoaded] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      dispatch(setLanguage(isLanguage(stored) ? stored : browserLanguage()));
    } finally {
      setStoredLanguageLoaded(true);
    }
  }, [dispatch]);

  useEffect(() => {
    document.documentElement.lang = language;
    if (storedLanguageLoaded) {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    }
  }, [language, storedLanguageLoaded]);

  return null;
}

// Loads what library cards show on hover and keeps localStorage in sync.
function CardDetailsSync() {
  const dispatch = useAppDispatch();
  const cardDetails = useAppSelector((state) => state.settings.cardDetails);
  const [storedLoaded, setStoredLoaded] = useState(false);

  useEffect(() => {
    try {
      dispatch(setCardDetails(parseCardDetails(window.localStorage.getItem(CARD_DETAILS_STORAGE_KEY))));
    } finally {
      setStoredLoaded(true);
    }
  }, [dispatch]);

  useEffect(() => {
    if (storedLoaded) {
      window.localStorage.setItem(CARD_DETAILS_STORAGE_KEY, JSON.stringify(cardDetails));
    }
  }, [cardDetails, storedLoaded]);

  return null;
}

// Loads the particles behind the pages and keeps localStorage in sync.
function ParticlesSync() {
  const dispatch = useAppDispatch();
  const particles = useAppSelector((state) => state.settings.particles);
  const [storedLoaded, setStoredLoaded] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(PARTICLES_STORAGE_KEY);
      dispatch(setParticles(PROFILE_BACKGROUNDS.find((id) => id === stored) ?? 'none'));
    } finally {
      setStoredLoaded(true);
    }
  }, [dispatch]);

  useEffect(() => {
    if (storedLoaded) window.localStorage.setItem(PARTICLES_STORAGE_KEY, particles);
  }, [particles, storedLoaded]);

  return null;
}

// Provides Redux + dark MUI theme to the App Router tree.
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [store] = useState<AppStore>(() => makeStore());

  return (
    <Provider store={store}>
      <RuntimeThemeProvider>
        {children}
      </RuntimeThemeProvider>
    </Provider>
  );
}

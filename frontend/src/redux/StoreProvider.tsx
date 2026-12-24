'use client';

import { ThemeProvider, CssBaseline } from '@mui/material';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Provider, useStore } from 'react-redux';
import { makeStore, type AppStore, type RootState } from './store';
import { useAppDispatch, useAppSelector } from './hooks';
import { AUTH_STORAGE_KEY } from './slices/authSlice';
import { parseCardDetails, setCardDetails, setLanguage, setParticles, setPrimaryColor } from './slices/settingsSlice';
import { DEFAULT_PRIMARY_COLOR, palette } from '@/lib/palette';
import { createMediaVaultTheme } from '@/lib/theme';
import { PROFILE_BACKGROUNDS } from '@/types/profile';
import { LANGUAGE_STORAGE_KEY, browserLanguage, isLanguage } from '@/i18n/language';

const OLD_PRIMARY_COLOR_STORAGE_KEY = 'media-vault-primary-color';
const primaryColorKey = (username: string) => `${OLD_PRIMARY_COLOR_STORAGE_KEY}:${username}`;
const CARD_DETAILS_STORAGE_KEY = 'media-vault-card-details';
const PARTICLES_STORAGE_KEY = 'media-vault-particles';

// Checks if a value is a valid hex color.
function isHexColor(value: string): boolean {
  return /^#[\da-f]{6}$/i.test(value);
}

const channelsOf = (hexColor: string) =>
  [1, 3, 5].map((offset) => Number.parseInt(hexColor.slice(offset, offset + 2), 16));

function luminanceOf(hexColor: string): number {
  const [red, green, blue] = channelsOf(hexColor).map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

// Calculates the contrast color for a given hex color.
function getContrastColor(hexColor: string): string {
  return luminanceOf(hexColor) > 0.179 ? '#0a0a0a' : '#ffffff';
}

// 4.5:1 (WCAG AA) against the lightest surface, palette.surfaceElevated.
const MIN_LUMINANCE = 4.5 * (luminanceOf(palette.surfaceElevated) + 0.05) - 0.05;

// The chosen color, mixed with just enough white to be readable on the dark surfaces.
function readableOnDark(hexColor: string): string {
  let color = hexColor;
  for (let white = 0.05; luminanceOf(color) < MIN_LUMINANCE; white += 0.05) {
    const mixed = channelsOf(hexColor).map((value) => Math.round(value + (255 - value) * white));
    color = `#${mixed.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
  }
  return color;
}

// Provides the dark MUI theme to the App Router tree.
function RuntimeThemeProvider({ children }: { children: React.ReactNode }) {
  const language = useAppSelector((state) => state.settings.language);
  const primaryColor = readableOnDark(useAppSelector((state) => state.settings.primaryColor));
  const primaryContrast = getContrastColor(primaryColor);
  const theme = useMemo(
    () => createMediaVaultTheme(primaryColor, primaryContrast, language),
    [primaryColor, primaryContrast, language],
  );

  useEffect(() => {
    document.documentElement.style.setProperty('--media-vault-primary', primaryColor);
    document.documentElement.style.setProperty('--media-vault-primary-contrast', primaryContrast);
  }, [primaryColor, primaryContrast]);

  return (
    <ThemeProvider theme={theme}>
      <PrimaryColorSync />
      <LanguageSync />
      <CardDetailsSync />
      <ParticlesSync />
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}

// Keeps the accent color of each account on this device; without a login it is the default one.
function PrimaryColorSync() {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const username = useAppSelector((state) => state.auth.username);
  const primaryColor = useAppSelector((state) => state.settings.primaryColor);
  // Account whose color is loaded.
  const owner = useRef<string | null>(null);

  // Before the loading effect: a change of account must not be saved as its color.
  useEffect(() => {
    if (owner.current) window.localStorage.setItem(primaryColorKey(owner.current), primaryColor);
    // Runs on a new color only.
  }, [primaryColor]);

  useEffect(() => {
    // The auth slice stores the name at once; reading it here avoids a flash of the default color at the start.
    const name = window.localStorage.getItem(AUTH_STORAGE_KEY);
    const renamed = owner.current != null && name != null && owner.current !== name;
    const previous = owner.current;
    owner.current = name;
    if (previous === name) return;
    if (renamed) {
      window.localStorage.setItem(primaryColorKey(name), store.getState().settings.primaryColor);
      window.localStorage.removeItem(primaryColorKey(previous!));
      return;
    }
    // Up to now there was one color for the whole device; it goes to the account that is logged in.
    const shared = name && window.localStorage.getItem(OLD_PRIMARY_COLOR_STORAGE_KEY);
    if (shared) window.localStorage.removeItem(OLD_PRIMARY_COLOR_STORAGE_KEY);
    const stored = name && (window.localStorage.getItem(primaryColorKey(name)) ?? shared);
    dispatch(setPrimaryColor(stored && isHexColor(stored) ? stored : DEFAULT_PRIMARY_COLOR));
    if (shared && name) window.localStorage.setItem(primaryColorKey(name), stored || DEFAULT_PRIMARY_COLOR);
  }, [dispatch, store, username]);

  return null;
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

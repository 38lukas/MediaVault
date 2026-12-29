import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { DEFAULT_PRIMARY_COLOR } from '@/lib/palette';
import { DEFAULT_LANGUAGE, type Language } from '@/i18n/language';
import type { ProfileBackgroundId } from '@/types/profile';
import { clearUsername } from './authSlice';

// How library cards look, each switchable in the settings: what they show on hover, the status dot, the tilt, the
// flash of light and dropped titles in gray at the end of their section.
export const CARD_DETAILS = ['title', 'rating', 'status', 'fact', 'badges', 'dot', 'dropped', 'tilt', 'flash'] as const;
export type CardDetail = (typeof CARD_DETAILS)[number];
export type CardDetails = Record<CardDetail, boolean>;

// Anything missing or unknown in the stored value counts as on, except the flash: it has to be switched on.
export function parseCardDetails(stored: string | null): CardDetails {
  let value: Partial<Record<CardDetail, unknown>> | null = null;
  try {
    value = JSON.parse(stored ?? 'null');
  } catch {
    // Damaged value: everything on.
  }
  return Object.fromEntries(CARD_DETAILS.map((id) => [id, id === 'flash' ? value?.[id] === true : value?.[id] !== false])) as CardDetails;
}

interface SettingsState {
  // Unsaved changes per settings page; a page is only listed while it differs from what is saved.
  drafts: Record<string, Record<string, unknown>>;
  primaryColor: string;
  language: Language;
  cardDetails: CardDetails;
  // Particles floating behind every page; the themes match the profile backgrounds.
  particles: ProfileBackgroundId;
}

const initialState: SettingsState = {
  drafts: {},
  primaryColor: DEFAULT_PRIMARY_COLOR,
  language: DEFAULT_LANGUAGE,
  cardDetails: parseCardDetails(null),
  particles: 'none',
};

// Settings: drafts of the settings pages, plus the choices kept on this device (color, language, card details, particles).
const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    setPrimaryColor(state, action: PayloadAction<string>) {
      state.primaryColor = action.payload;
    },
    setLanguage(state, action: PayloadAction<Language>) {
      state.language = action.payload;
    },
    setCardDetails(state, action: PayloadAction<Partial<CardDetails>>) {
      Object.assign(state.cardDetails, action.payload);
    },
    setParticles(state, action: PayloadAction<ProfileBackgroundId>) {
      state.particles = action.payload;
    },
    // An empty draft removes the page from the list.
    setDraft(state, action: PayloadAction<{ page: string; draft: Record<string, unknown> }>) {
      const { page, draft } = action.payload;
      if (Object.keys(draft).length > 0) state.drafts[page] = draft;
      else delete state.drafts[page];
    },
  },
  extraReducers: (builder) => {
    builder.addCase(clearUsername, (state) => {
      state.drafts = {};
    });
  },
});

export const { setPrimaryColor, setLanguage, setCardDetails, setParticles, setDraft } = settingsSlice.actions;

export default settingsSlice.reducer;

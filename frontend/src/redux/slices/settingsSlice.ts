import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { DEFAULT_PRIMARY_COLOR } from '@/lib/palette';
import { DEFAULT_LANGUAGE, type Language } from '@/i18n/language';
import { clearUsername } from './authSlice';

// What a library card can show on hover, each switchable in the settings.
export const CARD_DETAILS = ['title', 'rating', 'status', 'fact', 'badges'] as const;
export type CardDetail = (typeof CARD_DETAILS)[number];
export type CardDetails = Record<CardDetail, boolean>;

// Anything missing or unknown in the stored value counts as on.
export function parseCardDetails(stored: string | null): CardDetails {
  let value: Partial<Record<CardDetail, unknown>> | null = null;
  try {
    value = JSON.parse(stored ?? 'null');
  } catch {
    // Damaged value: everything on.
  }
  return Object.fromEntries(CARD_DETAILS.map((id) => [id, value?.[id] !== false])) as CardDetails;
}

interface SettingsState {
  // Unsaved changes per settings page; a page is only listed while it differs from what is saved.
  drafts: Record<string, Record<string, unknown>>;
  primaryColor: string;
  language: Language;
  cardDetails: CardDetails;
}

const initialState: SettingsState = {
  drafts: {},
  primaryColor: DEFAULT_PRIMARY_COLOR,
  language: DEFAULT_LANGUAGE,
  cardDetails: parseCardDetails(null),
};

// Settings: drafts of the settings pages, plus the choices kept on this device (color, language, card details).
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

export const { setPrimaryColor, setLanguage, setCardDetails, setDraft } = settingsSlice.actions;

export default settingsSlice.reducer;

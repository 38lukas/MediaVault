// Supported UI languages. Stored per device in localStorage, like the primary color.
export const LANGUAGES = ['en', 'de'] as const;
export type Language = (typeof LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = 'en';
export const LANGUAGE_STORAGE_KEY = 'media-vault-language';

// Names shown in the language picker, each in its own language.
export const LANGUAGE_NAMES: Record<Language, string> = {
  en: 'English',
  de: 'Deutsch',
};

// BCP 47 locale used for dates and numbers.
export const LANGUAGE_LOCALES: Record<Language, string> = {
  en: 'en-US',
  de: 'de-DE',
};

// True when value is a supported language code
export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);
}

// German when the browser prefers it, English otherwise.
export function browserLanguage(): Language {
  if (typeof navigator === 'undefined') return DEFAULT_LANGUAGE;
  return navigator.language?.toLowerCase().startsWith('de') ? 'de' : DEFAULT_LANGUAGE;
}

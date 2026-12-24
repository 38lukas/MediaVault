import { useCallback } from 'react';
import { useAppSelector } from '@/redux/hooks';
import { LANGUAGE_LOCALES, type Language } from './language';
import type { Message, Messages } from './types';
import { achievementsMessages } from './messages/achievements';
import { authMessages } from './messages/auth';
import { commonMessages } from './messages/common';
import { errorMessages } from './messages/errors';
import { friendsMessages } from './messages/friends';
import { journalMessages } from './messages/journal';
import { libraryMessages } from './messages/library';
import { listsMessages } from './messages/lists';
import { mediaMessages } from './messages/media';
import { modalMessages } from './messages/modal';
import { notificationsMessages } from './messages/notifications';
import { privacyMessages } from './messages/privacy';
import { profileMessages } from './messages/profile';
import { recapMessages } from './messages/recap';
import { settingsMessages } from './messages/settings';
import { statsMessages } from './messages/stats';
import { steamMessages } from './messages/steam';

export * from './language';

const messages = {
  ...achievementsMessages,
  ...authMessages,
  ...commonMessages,
  ...errorMessages,
  ...friendsMessages,
  ...journalMessages,
  ...libraryMessages,
  ...listsMessages,
  ...mediaMessages,
  ...modalMessages,
  ...notificationsMessages,
  ...privacyMessages,
  ...profileMessages,
  ...recapMessages,
  ...settingsMessages,
  ...statsMessages,
  ...steamMessages,
};

export type TranslationKey = keyof typeof messages;
export type TranslateParams = Record<string, string | number>;
export type TFunction = (key: TranslationKey, params?: TranslateParams) => string;

// True when a runtime string (e.g. `status.${status}`) is a known key
export function isTranslationKey(key: string): key is TranslationKey {
  return key in messages;
}

// Text for a key in the given language. {name} placeholders are filled from params;
// with params.count === 1 a "<key>_one" variant is used when it exists.
export function translate(language: Language, key: TranslationKey, params?: TranslateParams): string {
  let message: Message = messages[key];
  if (params?.count === 1) {
    message = (messages as Messages)[`${key}_one`] ?? message;
  }
  const text = message[language];
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

// Current UI language
export function useLanguage(): Language {
  return useAppSelector((state) => state.settings.language);
}

// Locale for dates and numbers in the current language (e.g. "de-DE")
export function useLocale(): string {
  return LANGUAGE_LOCALES[useLanguage()];
}

// Translate function bound to the current language; components using it re-render on a switch.
export function useT(): TFunction {
  const language = useLanguage();
  return useCallback(
    (key: TranslationKey, params?: TranslateParams) => translate(language, key, params),
    [language],
  );
}

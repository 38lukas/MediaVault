import type { Language } from './language';

// One UI text in every supported language.
export type Message = Record<Language, string>;
export type Messages = Record<string, Message>;

// Choices that belong to this device, not to the account.
const START_PAGES = ['profile', 'library', 'journal', 'lists'] as const;
export type StartPage = (typeof START_PAGES)[number];

const START_PAGE_KEY = 'media-vault-start-page';
const LIBRARY_MEMORY_KEY = 'media-vault-library-memory';
const QUESTIONS_KEY = 'media-vault-rating-questions';
const QUESTION_COUNT_KEY = 'media-vault-rating-question-count';

// Null while the page is built on the server.
const read = (key: string) => (typeof window === 'undefined' ? null : window.localStorage.getItem(key));

// The page the app opens with.
export function getStartPage(): StartPage {
  const stored = read(START_PAGE_KEY);
  return START_PAGES.find((page) => page === stored) ?? 'profile';
}

export function setStartPage(value: StartPage): void {
  window.localStorage.setItem(START_PAGE_KEY, value);
}

// True: the library opens the way it was left; false: with the default view from the settings.
export function getLibraryMemory(): boolean {
  return read(LIBRARY_MEMORY_KEY) === 'true';
}

export function setLibraryMemory(value: boolean): void {
  window.localStorage.setItem(LIBRARY_MEMORY_KEY, String(value));
}

// True unless switched off: finished titles get their rarity from a few questions.
export function getRatingQuestions(): boolean {
  return read(QUESTIONS_KEY) !== 'false';
}

export function setRatingQuestions(value: boolean): void {
  window.localStorage.setItem(QUESTIONS_KEY, String(value));
}

// Questions per title; the last choice is more than there are for any title and so means all.
export const QUESTION_COUNTS = [5, 10, 15, 20, 25, 100] as const;
export const ALL_QUESTIONS = 100;

export function getQuestionCount(): number {
  const stored = Number(read(QUESTION_COUNT_KEY));
  return QUESTION_COUNTS.find((count) => count === stored) ?? 10;
}

export function setQuestionCount(value: number): void {
  window.localStorage.setItem(QUESTION_COUNT_KEY, String(value));
}

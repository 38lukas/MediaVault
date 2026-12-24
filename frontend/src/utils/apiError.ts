import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { type TFunction, type TranslateParams } from '@/i18n';
import { errorMessages } from '@/i18n/messages/errors';

type ErrorKey = keyof typeof errorMessages;

// Server texts and their variable parts, e.g. "Password must be at least {count} characters".
const KNOWN_DETAILS = (Object.keys(errorMessages) as ErrorKey[]).map((key) => {
  const [first, ...rest] = errorMessages[key].en
    .split(/\{(\w+)\}/)
    .map((part, index) => (index % 2 ? `(?<${part}>.+)` : part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  return { key, pattern: new RegExp(`^${first}${rest.join('')}$`) };
});

// User-facing message for a failed request: the server's own text in the UI language when it is a known one
// (i18n/messages/errors.ts), otherwise the caller's fallback, which should say what did not work.
export function getApiErrorMessage(error: unknown, fallback: string, t: TFunction): string {
  if (!isFetchBaseQueryError(error)) return fallback;
  if (error.status === 'FETCH_ERROR' || error.status === 'TIMEOUT_ERROR') return t('common.networkError');

  const detail = (error.data as { detail?: unknown } | null | undefined)?.detail;
  if (typeof detail !== 'string') return fallback;
  for (const { key, pattern } of KNOWN_DETAILS) {
    const match = pattern.exec(detail.trim());
    if (match) return t(key, match.groups as TranslateParams | undefined);
  }
  return fallback;
}

function isFetchBaseQueryError(error: unknown): error is FetchBaseQueryError {
  return typeof error === 'object' && error !== null && 'status' in error;
}

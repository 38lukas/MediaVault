import type { SerializedError } from '@reduxjs/toolkit';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { TFunction } from '@/i18n';

// Extract a user-facing message from an RTK Query / fetchBaseQuery error.
// Server `detail` texts are shown as sent; t translates the network error.
export function getApiErrorMessage(error: unknown, fallback: string, t: TFunction): string {
  if (!error || typeof error !== 'object') return fallback;
  const NETWORK_UNAVAILABLE_MESSAGE = t('common.networkError');

  if (isFetchBaseQueryError(error)) {
    if (error.status === 'FETCH_ERROR' || error.status === 'TIMEOUT_ERROR') {
      return NETWORK_UNAVAILABLE_MESSAGE;
    }

    const fromData = messageFromData(error.data);
    if (fromData) return fromData;

    if ('error' in error && typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }
  }

  if (isSerializedError(error) && error.message?.trim()) {
    if (isFailedFetchMessage(error.message)) {
      return NETWORK_UNAVAILABLE_MESSAGE;
    }
    return error.message;
  }

  return fallback;
}

// Detect browser "failed to fetch" / network error messages
function isFailedFetchMessage(message: string): boolean {
  const lower = message.toLowerCase();
  return lower.includes('failed to fetch') || lower.includes('networkerror');
}

// Narrow unknown errors to FetchBaseQueryError
function isFetchBaseQueryError(error: object): error is FetchBaseQueryError {
  return 'status' in error;
}

// Narrow unknown errors to SerializedError
function isSerializedError(error: object): error is SerializedError {
  return 'message' in error || 'name' in error || 'code' in error || 'stack' in error;
}

// Read FastAPI-style detail or a plain string from response data
function messageFromData(data: unknown): string | null {
  if (data == null) return null;

  if (typeof data === 'string') {
    const trimmed = data.trim();
    return trimmed || null;
  }

  if (typeof data !== 'object' || !('detail' in data)) return null;

  const detail = (data as { detail: unknown }).detail;
  if (detail == null) return null;

  if (typeof detail === 'string') {
    const trimmed = detail.trim();
    return trimmed || null;
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0];
    if (typeof first === 'object' && first !== null && 'msg' in first) {
      return String((first as { msg: unknown }).msg);
    }
    return String(first);
  }

  return String(detail);
}

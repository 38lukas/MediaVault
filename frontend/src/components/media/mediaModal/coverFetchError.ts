import type { TFunction } from '@/i18n';
import { getApiErrorMessage } from '@/utils/apiError';
import type { CoverProvider } from './constants';

// Builds a short lookup error from an RTK / HTTP failure.
export function coverFetchErrorMessage(err: unknown, provider: CoverProvider, t: TFunction): string {
  const status: number | string | null =
    err && typeof err === 'object' && 'status' in err
      ? ((err as { status: number | string }).status ?? null)
      : null;

  if (status === 404) {
    return provider === 'IGDB' ? t('cover.error.noGame') : t('cover.error.noCover', { provider });
  }
  if (status === 400) {
    return provider === 'Open Library'
      ? t('cover.error.rejected', { provider })
      : t('cover.error.notConfigured', { provider });
  }
  if (status === 502) return t('cover.error.unavailable', { provider });

  const detail = getApiErrorMessage(err, '', t);
  if (detail && detail.length <= 80) return detail;

  return t('cover.error.failed', { provider });
}

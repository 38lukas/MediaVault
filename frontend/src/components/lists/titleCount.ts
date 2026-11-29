import { type TFunction } from '@/i18n';

export function titleCount(t: TFunction, count: number): string {
  if (count === 0) return t('lists.empty');
  return t('lists.titleCount', { count });
}

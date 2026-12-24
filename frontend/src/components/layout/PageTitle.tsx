'use client';

import { usePathname } from 'next/navigation';
import { useT, type TranslationKey } from '@/i18n';
import { useAppSelector } from '@/redux/hooks';

const TITLES: Record<string, TranslationKey> = {
  '/': 'nav.profile',
  '/achievements': 'nav.achievements',
  '/activity': 'activity.title',
  '/friends': 'nav.friends',
  '/journal': 'nav.journal',
  '/library': 'nav.library',
  '/lists': 'nav.lists',
  '/recap': 'recap.title',
  '/settings': 'nav.settings',
  '/stats': 'stats.title',
};

// Browser tab title "<page> · MediaVault" in the UI language. New pages need a line in TITLES.
export function PageTitle() {
  const t = useT();
  const pathname = usePathname();
  const loggedIn = useAppSelector((state) => state.auth.username != null);
  const page = pathname === '/privacy' ? 'privacy.title' : loggedIn ? TITLES[pathname] : undefined;
  return <title>{page ? `${t(page)} · MediaVault` : 'MediaVault'}</title>;
}

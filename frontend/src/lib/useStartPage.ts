import { useEffect, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { getStartPage } from '@/lib/devicePrefs';

const OPENED_STORAGE_KEY = 'media-vault-opened';

// Leads the first open of the app in this tab to the chosen start page. True while it is on its way there,
// so the profile does not flash up first.
export function useStartPage(loggedIn: boolean, viewingAs: string | null): boolean {
  const router = useRouter();
  const pathname = usePathname();
  const [opening, startOpening] = useTransition();

  useEffect(() => {
    if (!loggedIn || window.sessionStorage.getItem(OPENED_STORAGE_KEY)) return;
    window.sessionStorage.setItem(OPENED_STORAGE_KEY, 'true');
    // The profile link opened in a new tab comes from the app itself and must show the profile.
    if (pathname !== '/' || viewingAs || document.referrer.startsWith(window.location.origin)) return;
    const page = getStartPage();
    if (page !== 'profile') startOpening(() => router.replace(`/${page}`));
  }, [loggedIn, viewingAs, pathname, router]);

  return opening;
}

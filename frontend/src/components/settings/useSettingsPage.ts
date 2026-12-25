import type { MouseEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { parseSettingsPage, type SettingsPageId } from './settingsPages';

// Marks history entries opened from the list, so "up" can step back instead of adding an entry.
const FROM_LIST = 'mvSettingsFromList';

const urlOf = (page: SettingsPageId) => `/settings?page=${page}`;

// The open settings page lives in the URL (?page=), so reload, links and the back button work.
// Null is the overview: the list of pages on phones, the first page on larger screens.
export function useSettingsPage() {
  const page = parseSettingsPage(useSearchParams().get('page'));

  // Next.js picks up native history calls; its router state is added by itself.
  const open = (next: SettingsPageId) => {
    if (next === page) return;
    window.history.pushState({ [FROM_LIST]: page === null }, '', urlOf(next));
    window.scrollTo(0, 0);
  };

  const up = () => {
    if (window.history.state?.[FROM_LIST]) window.history.back();
    else window.history.replaceState(null, '', '/settings');
  };

  // A real link, so opening in a new tab works; a plain click stays in the page.
  const linkTo = (next: SettingsPageId) => ({
    component: 'a' as const,
    href: urlOf(next),
    onClick: (event: MouseEvent) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open(next);
    },
  });

  return { page, linkTo, up };
}

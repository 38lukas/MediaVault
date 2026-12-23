import type { MouseEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { areaOf, isSettingsPageId, type SettingsPageId } from './settingsPages';

// Marks history entries opened from the level above, so "up" can step back instead of adding an entry.
const FROM_PARENT = 'mvSettingsFromParent';

const urlOf = (page: SettingsPageId | null) => (page ? `/settings?page=${page}` : '/settings');

const parentOf = (page: SettingsPageId): SettingsPageId | null => {
  const area = areaOf(page).id;
  return area === page ? null : area;
};

// The open settings page lives in the URL (?page=), so reload, links and the back button work.
// Null is the overview: the list of areas on phones, the first page on larger screens.
export function useSettingsPage() {
  const value = useSearchParams().get('page');
  const page = isSettingsPageId(value) ? value : null;

  // Next.js picks up native history calls; its router state is added by itself.
  const open = (next: SettingsPageId) => {
    if (next === page) return;
    window.history.pushState({ [FROM_PARENT]: parentOf(next) === page }, '', urlOf(next));
    window.scrollTo(0, 0);
  };

  const up = () => {
    if (!page) return;
    if (window.history.state?.[FROM_PARENT]) window.history.back();
    else window.history.replaceState(null, '', urlOf(parentOf(page)));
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

  return { page, parent: page && parentOf(page), linkTo, up };
}

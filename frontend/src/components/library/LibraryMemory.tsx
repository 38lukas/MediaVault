'use client';

import { useEffect } from 'react';
import { useStore } from 'react-redux';
import { getLibraryMemory } from '@/lib/devicePrefs';
import type { RootState } from '@/redux/store';
import { libraryView, parseLibraryView, restoreLibraryView } from '@/redux/slices/libraryUiSlice';

// Keeps search, filters, sorting, folds and scroll position of the library over a reload, and with the setting
// "open the library as I left it" also until the next visit (without the scroll position).
export function LibraryMemory({ username }: { username: string }) {
  const store = useStore<RootState>();

  useEffect(() => {
    const key = `media-vault-library:${username}`;
    const session = parseLibraryView(window.sessionStorage.getItem(key));
    const lastVisit = !session && getLibraryMemory() ? parseLibraryView(window.localStorage.getItem(key)) : null;
    if (session) store.dispatch(restoreLibraryView(session));
    else if (lastVisit) store.dispatch(restoreLibraryView({ ...lastVisit, scrollTop: 0 }));

    let saved = store.getState().libraryUi;
    const save = () => {
      const state = store.getState().libraryUi;
      saved = state;
      // Logged out, or the account's defaults are not there yet.
      if (!state.defaultsApplied) {
        window.sessionStorage.removeItem(key);
        return;
      }
      const view = JSON.stringify(libraryView(state));
      window.sessionStorage.setItem(key, view);
      if (getLibraryMemory()) window.localStorage.setItem(key, view);
    };
    const unsubscribe = store.subscribe(() => {
      if (store.getState().libraryUi !== saved) save();
    });
    // The setting may have been switched on without touching the library afterwards.
    document.addEventListener('visibilitychange', save);
    return () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', save);
    };
  }, [store, username]);

  return null;
}

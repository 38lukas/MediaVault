import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setDraft } from '@/redux/slices/settingsSlice';
import type { SettingsPageId } from './settingsPages';

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// Typed text of one settings page that is not applied yet; switches and selects save at once (SaveFeedback.tsx).
// It stays in the store, so leaving the page does not lose it.
export function useSettingsDraft<T extends object>(page: SettingsPageId, saved: T) {
  const dispatch = useAppDispatch();
  const draft = useAppSelector((state) => state.settings.drafts[page]) as Partial<T> | undefined;

  return {
    current: { ...saved, ...draft },
    // Only the fields that differ from what is saved.
    changes: (draft ?? {}) as Partial<T>,
    dirty: draft !== undefined,
    change: (patch: Partial<T>) => {
      const changed = Object.entries({ ...draft, ...patch }).filter(
        ([key, value]) => !same(value, saved[key as keyof T]),
      );
      dispatch(setDraft({ page, draft: Object.fromEntries(changed) }));
    },
    discard: () => dispatch(setDraft({ page, draft: {} })),
  };
}

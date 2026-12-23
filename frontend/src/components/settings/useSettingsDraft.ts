import { useUpdateUserSettingsMutation, type UserSettingsUpdate } from '@/redux/api';
import { userEndpoints } from '@/redux/api/userEndpoints';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setDraft } from '@/redux/slices/settingsSlice';
import type { SettingsPageId } from './settingsPages';

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// Unsaved changes of one settings page. They stay in the store, so leaving the page does not lose them.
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

// Saves user settings and puts the answer into the cache right away, so the page never flashes the old values.
export function useSaveUserSettings() {
  const dispatch = useAppDispatch();
  const [update] = useUpdateUserSettingsMutation();
  return async (changes: UserSettingsUpdate) => {
    const settings = await update(changes).unwrap();
    dispatch(userEndpoints.util.updateQueryData('getUserSettings', undefined, () => settings));
  };
}

import { useUpdateSteamSettingsMutation } from '@/redux/api';
import { integrationsEndpoints } from '@/redux/api/integrationsEndpoints';
import { useAppDispatch } from '@/redux/hooks';
import type { SteamSettingsUpdate } from '@/types/steam';

// Saves Steam settings and puts the answer into the cache right away, so the page never flashes the old values.
export function useSaveSteamSettings() {
  const dispatch = useAppDispatch();
  const [update] = useUpdateSteamSettingsMutation();
  return async (changes: SteamSettingsUpdate) => {
    const saved = await update(changes).unwrap();
    dispatch(
      integrationsEndpoints.util.updateQueryData('getLinkedAccounts', undefined, (accounts) =>
        accounts.map((account) => (account.provider === saved.provider ? saved : account)),
      ),
    );
  };
}

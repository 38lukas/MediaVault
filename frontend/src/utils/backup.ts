import { entriesEndpoints } from '@/redux/api/entriesEndpoints';
import { listsEndpoints } from '@/redux/api/listsEndpoints';
import { profileEndpoints } from '@/redux/api/profileEndpoints';
import { userEndpoints } from '@/redux/api/userEndpoints';
import type { AppDispatch } from '@/redux/store';
import { toDateKey } from './calendar';

// Fetches the user's data fresh and saves it as one JSON file; throws without saving if a request fails.
export async function downloadBackup(dispatch: AppDispatch): Promise<void> {
  const fresh = { forceRefetch: true };
  const entriesRequest = dispatch(entriesEndpoints.endpoints.getMediaEntries.initiate(undefined, fresh));
  const listsRequest = dispatch(listsEndpoints.endpoints.getMediaLists.initiate(undefined, fresh));
  const statsRequest = dispatch(profileEndpoints.endpoints.getProfileStats.initiate(undefined, fresh));
  const settingsRequest = dispatch(userEndpoints.endpoints.getUserSettings.initiate(undefined, fresh));
  try {
    const [entries, lists, stats, settings] = await Promise.all([
      entriesRequest.unwrap(),
      listsRequest.unwrap(),
      statsRequest.unwrap(),
      settingsRequest.unwrap(),
    ]);
    const now = new Date();
    const backup = {
      app: 'MediaVault',
      format_version: 1,
      exported_at: now.toISOString(),
      entries,
      lists: lists.map(({ id, name, description, items }) => ({
        id,
        name,
        description,
        entry_ids: [...items].sort((a, b) => a.position - b.position).map((item) => item.entry.id),
      })),
      favorites: stats.favorites,
      settings,
    };
    saveFile(JSON.stringify(backup, null, 2), `mediavault-${toDateKey(now)}.json`);
  } finally {
    // Only drops the subscriptions made here; other components keep theirs.
    [entriesRequest, listsRequest, statsRequest, settingsRequest].forEach((request) => request.unsubscribe());
  }
}

function saveFile(content: string, fileName: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // Some browsers read the file only after the click, so the address must live a little longer.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

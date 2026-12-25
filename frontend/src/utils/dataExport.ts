import { entriesEndpoints } from '@/redux/api/entriesEndpoints';
import { listsEndpoints } from '@/redux/api/listsEndpoints';
import { profileEndpoints } from '@/redux/api/profileEndpoints';
import { userEndpoints } from '@/redux/api/userEndpoints';
import type { AppDispatch } from '@/redux/store';
import { toDateKey } from './calendar';

// 'library' is everything the user has entered, 'lists' only the lists with their titles.
export type DataScope = 'library' | 'lists';

// Fetches the user's data fresh and saves it as one JSON file; throws without saving if a request fails.
export async function exportData(dispatch: AppDispatch, scope: DataScope): Promise<void> {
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
    const inLists = new Set(lists.flatMap((list) => list.items.map((item) => item.entry?.id)));
    const content = {
      app: 'MediaVault',
      format_version: 1,
      exported_at: now.toISOString(),
      entries: scope === 'lists' ? entries.filter((entry) => inLists.has(entry.id)) : entries,
      lists: lists.map(({ id, name, description, items }) => {
        const sorted = [...items].sort((a, b) => a.position - b.position);
        return {
          id,
          name,
          description,
          entry_ids: sorted.flatMap((item) => item.entry?.id ?? []),
          // Titles that are not in the library, with their place among all titles.
          missing: sorted.flatMap((item, position) => (item.missing ? { ...item.missing, position } : [])),
        };
      }),
      ...(scope === 'library' && { favorites: stats.favorites, settings }),
    };
    const name = scope === 'lists' ? 'mediavault-lists' : 'mediavault';
    saveFile(JSON.stringify(content, null, 2), `${name}-${toDateKey(now)}.json`);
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

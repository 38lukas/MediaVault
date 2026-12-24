import type { SyncChange } from '@/types/steam';

// Steam store artwork, tried in order when a change has no MediaVault cover.
export function steamCoverUrls(appId: string): string[] {
  const base = `https://cdn.cloudflare.steamstatic.com/steam/apps/${encodeURIComponent(appId)}`;
  return [`${base}/library_600x900.jpg`, `${base}/header.jpg`];
}

export function changeTitle(change: SyncChange): string {
  return change.entry_title ?? change.title;
}

import type { SyncChange } from '@/redux/api/types';

// "12h 30m" / "45m", same short form as the activity log.
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours && rest) return `${hours}h ${rest}m`;
  if (hours) return `${hours}h`;
  return `${rest}m`;
}

// Steam store artwork, tried in order when a change has no MediaVault cover.
export function steamCoverUrls(appId: string): string[] {
  const base = `https://cdn.cloudflare.steamstatic.com/steam/apps/${encodeURIComponent(appId)}`;
  return [`${base}/library_600x900.jpg`, `${base}/header.jpg`];
}

export function changeTitle(change: SyncChange): string {
  return change.entry_title ?? change.title;
}

export function sumMinutes(days: Record<string, number> | null | undefined): number {
  return Object.values(days ?? {}).reduce((sum, minutes) => sum + minutes, 0);
}

// Total playtime of a game after the minutes logged on all its journal days changed from `before` to `after`.
// Not for games whose playtime Steam keeps (`playtime_synced`). Null = no playtime.
export function playtimeAfterLog(
  playtime: number | null | undefined,
  before: number,
  after: number,
): number | null {
  if (after === before) return playtime ?? null;
  // Days logged before journal minutes counted: an empty total starts with all of them, and minutes that
  // are not part of the total cannot be taken out of it.
  if (!playtime) return after > before ? after : null;
  if (after < before && playtime < before) return playtime;
  // Taking back the only logged time leaves the field empty again instead of showing 0.
  return Math.max(0, playtime + after - before) || null;
}

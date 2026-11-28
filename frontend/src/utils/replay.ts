// A year's replay unlocks on 1 January of the next year (the backend enforces it, German time).

// The running year, whose replay is still locked.
export function runningYear(): number {
  return new Date().getFullYear();
}

// Newest year with a replay: last year.
export function latestReplayYear(): number {
  return runningYear() - 1;
}

// Year from ?year=, or last year when it is missing, not a sensible year, or not unlocked yet.
export function parseReplayYear(value: string | null): number {
  const year = Number(value);
  return Number.isInteger(year) && year >= 1900 && year < runningYear() ? year : latestReplayYear();
}

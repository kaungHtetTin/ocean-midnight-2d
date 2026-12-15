// Match Lottery::compareScheduleTimes: 01:00 through 23:59, then 00:00–00:59.
// This is display order; it does not change a result's date or release time.
export function compareScheduleTimes(first: string, second: string): number {
  return Number(first < "01:00") - Number(second < "01:00") ||
    first.localeCompare(second);
}

export function sortByScheduleTime<T extends { time: string }>(items: readonly T[]): T[] {
  return [...items].sort((first, second) => compareScheduleTimes(first.time, second.time));
}

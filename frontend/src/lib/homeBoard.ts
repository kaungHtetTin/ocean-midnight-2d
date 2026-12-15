import type { Day, DrawResult } from "./types";

export type HomeBoard = {
  mode: "random" | "winning" | "waiting";
  result: DrawResult | null;
  nextTime?: string;
};

const WINNING_PERIOD_MS = 10 * 60 * 1000;
const MYANMAR_OFFSET_MS = 390 * 60 * 1000;
const DAY_START_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function selectHomeBoard(day: Day | null, now: number): HomeBoard {
  // Match Lottery::today: the lottery day runs from 01:00 through next-day 00:59.
  const date = new Date(now + MYANMAR_OFFSET_MS - DAY_START_MS).toISOString().slice(0, 10);
  if (!day || day.date !== date) return { mode: "random", result: null };

  const dueAt = (time: string) => Date.parse(`${date}T${time}:00+06:30`) +
    (time < "01:00" ? DAY_MS : 0);
  const times = [...new Set([
    ...day.schedules.filter((schedule) => schedule.active).map((schedule) => schedule.time),
    ...day.results.filter((result) => result.date === date).map((result) => result.time),
  ])].sort((first, second) => dueAt(first) - dueAt(second));
  const nextTime = times.find((time) => dueAt(time) > now);
  const dueTime = times.filter((time) => dueAt(time) <= now).at(-1);

  if (!dueTime || (nextTime && now >= dueAt(dueTime) + WINNING_PERIOD_MS)) {
    return { mode: "random", result: null, nextTime };
  }

  const result = day.results.find((item) =>
    item.date === date && item.time === dueTime && Date.parse(item.publishedAt) <= now,
  ) ?? null;
  // When a due result has not been published, wait for it rather than calling
  // a random number (or the previous draw) the winning result.
  return { mode: result ? "winning" : "waiting", result, nextTime: result ? nextTime : dueTime };
}
